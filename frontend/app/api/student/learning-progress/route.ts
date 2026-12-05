import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeStudent} from "../../../../lib/student-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const id=(v:unknown):v is string=>typeof v==="string"&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=BigInt("9223372036854775807");
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
async function access(){
 const url=process.env.LEARNING_PROGRESS_DATABASE_URL;
 if(process.env.PROLEARN_STUDENT_LOGIN_ENABLED!=="true"||process.env.PROLEARN_LEARNING_ENABLED!=="true"||process.env.PROLEARN_LEARNING_PROGRESS_ENABLED!=="true"||!url)return {ok:false,response:reply(503,{error:"Unavailable"})} as const;
 const token=(await cookies()).get("__Host-prolearn-student")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeStudent(a))return {ok:false,response:reply(403,{error:"Forbidden"})} as const;
 return {ok:true,a,sql:neon(url)} as const;
}
export async function GET(request:Request){
 const ctx=await access();if(!ctx.ok)return ctx.response;
 const p=new URL(request.url).searchParams,c=p.get("classId"),m=p.get("moduleId");
 if(!uuid(c)||!id(m))return reply(400,{error:"Invalid allocation"});
 try{const rows=await ctx.sql`SELECT unit_id::text FROM learning.my_unit_completion(${ctx.a.issuer},${ctx.a.subject},${c}::uuid,${m}::bigint)`;return reply(200,{completed:rows.map(row=>row.unit_id)});}catch{return reply(503,{error:"Unavailable"});}
}
export async function POST(request:Request){
 const expected=process.env.PROLEARN_APP_ORIGIN;
 if(!expected||request.headers.get("origin")!==expected||request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply(403,{error:"Forbidden"});
 const ctx=await access();if(!ctx.ok)return ctx.response;
 let b;try{const raw=await request.text();if(raw.length>4096)return reply(413,{error:"Request too large"});b=JSON.parse(raw);}catch{return reply(400,{error:"Invalid JSON"});}
 if(!b||typeof b!=="object"||!uuid(b.classId)||!id(b.moduleId)||!id(b.unitId)||typeof b.completed!=="boolean")return reply(400,{error:"Invalid completion"});
 try{const rows=await ctx.sql`SELECT learning.set_my_unit_completion(${ctx.a.issuer},${ctx.a.subject},${b.classId}::uuid,${b.moduleId}::bigint,${b.unitId}::bigint,${b.completed}) AS completed`;return reply(200,{completed:rows[0].completed});}catch(e){return (e as {code?:string}).code==="42501"?reply(403,{error:"Forbidden"}):reply(503,{error:"Unavailable"});}
}

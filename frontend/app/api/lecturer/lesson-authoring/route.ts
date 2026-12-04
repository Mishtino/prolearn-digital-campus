import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeLecturer} from "../../../../lib/lecturer-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const id=(v:unknown):v is string=>typeof v==="string"&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=BigInt("9223372036854775807");
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
async function access(){
 const url=process.env.LEARNING_AUTHOR_DATABASE_URL;
 if(process.env.PROLEARN_LECTURER_ENABLED!=="true"||process.env.PROLEARN_LEARNING_ENABLED!=="true"||process.env.PROLEARN_LEARNING_AUTHORING_ENABLED!=="true"||!url)return {error:reply(503,{error:"Unavailable"})} as const;
 const token=(await cookies()).get("__Host-prolearn-lecturer")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeLecturer(a))return {error:reply(403,{error:"Forbidden"})} as const;
 return {a,sql:neon(url)} as const;
}
export async function GET(request:Request){
 const ctx=await access();if("error" in ctx)return ctx.error;
 const p=new URL(request.url).searchParams,c=p.get("classId"),m=p.get("moduleId");
 if(!uuid(c)||!id(m))return reply(400,{error:"Invalid allocation"});
 try{const units=await ctx.sql`SELECT unit_id::text,position,title,content,published,revision FROM learning.lecturer_units(${ctx.a.issuer},${ctx.a.subject},${c}::uuid,${m}::bigint)`;return reply(200,{units});}catch{return reply(503,{error:"Unavailable"});}
}
export async function POST(request:Request){
 const origin=request.headers.get("origin");
 const expected=process.env.PROLEARN_APP_ORIGIN;
 if(!expected||origin!==expected||!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply(403,{error:"Forbidden"});
 const ctx=await access();if("error" in ctx)return ctx.error;
 let b;try{const raw=await request.text();if(raw.length>310000)return reply(413,{error:"Lesson too large"});b=JSON.parse(raw);}catch{return reply(400,{error:"Invalid JSON"});}
 if(!b||typeof b!=="object"||!uuid(b.classId)||!id(b.moduleId)||!(b.unitId===null||id(b.unitId))||!(b.unitId===null?b.revision===null:Number.isInteger(b.revision)&&b.revision>0&&b.revision<2147483647)||!Number.isInteger(b.position)||b.position<1||b.position>10000||typeof b.title!=="string"||!b.title.trim()||b.title.length>200||typeof b.content!=="string"||b.content.length>50000||typeof b.published!=="boolean"||(b.published&&!b.content.trim()))return reply(400,{error:"Invalid lesson"});
 try{const rows=await ctx.sql`SELECT learning.save_lecturer_unit(${ctx.a.issuer},${ctx.a.subject},${b.classId}::uuid,${b.moduleId}::bigint,${b.unitId}::bigint,${b.revision}::integer,${b.position}::integer,${b.title},${b.content},${b.published})::text AS unit_id`;return reply(200,{unitId:rows[0].unit_id});}catch(e){const code=(e as {code?:string}).code;if(code==="42501")return reply(403,{error:"Forbidden"});if(code==="40001"||code==="23505")return reply(409,{error:"Lesson changed or position already used. Reload and try again."});if(code==="22023")return reply(400,{error:"Invalid lesson"});return reply(503,{error:"Unavailable"});}
}

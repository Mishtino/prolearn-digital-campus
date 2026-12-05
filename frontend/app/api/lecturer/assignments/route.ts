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
 const url=process.env.ASSIGNMENT_LECTURER_DATABASE_URL;
 if(process.env.PROLEARN_LECTURER_ENABLED!=="true"||process.env.PROLEARN_ASSIGNMENTS_ENABLED!=="true"||!url)return {ok:false,response:reply(503,{error:"Unavailable"})} as const;
 const token=(await cookies()).get("__Host-prolearn-lecturer")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeLecturer(a))return {ok:false,response:reply(403,{error:"Forbidden"})} as const;
 return {ok:true,a,sql:neon(url)} as const;
}
export async function GET(request:Request){
 const ctx=await access();if(!ctx.ok)return ctx.response;
 const p=new URL(request.url).searchParams,c=p.get("classId"),m=p.get("moduleId");
 if(!uuid(c)||!id(m))return reply(400,{error:"Invalid allocation"});
 try{const assignments=await ctx.sql`SELECT assignment_id::text,title,instructions,due_at,max_points,published,answer,submitted_at FROM assessment.lecturer_assignments(${ctx.a.issuer},${ctx.a.subject},${c}::uuid,${m}::bigint)`;return reply(200,{assignments});}catch{return reply(503,{error:"Unavailable"});}
}
export async function POST(request:Request){
 const origin=process.env.PROLEARN_APP_ORIGIN;
 if(!origin||request.headers.get("origin")!==origin||request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply(403,{error:"Forbidden"});
 const ctx=await access();if(!ctx.ok)return ctx.response;
 let b;try{const raw=await request.text();if(raw.length>310000)return reply(413,{error:"Request too large"});b=JSON.parse(raw);}catch{return reply(400,{error:"Invalid JSON"});}
 if(!b||typeof b!=="object")return reply(400,{error:"Invalid request"});
 try{if(b.action==="publish"){if(!id(b.assignmentId))return reply(400,{error:"Invalid assignment"});await ctx.sql`SELECT assessment.publish_assignment(${ctx.a.issuer},${ctx.a.subject},${b.assignmentId}::bigint)`;return reply(200,{published:true});}if(!uuid(b.classId)||!id(b.moduleId)||typeof b.title!=="string"||!b.title.trim()||b.title.length>200||typeof b.instructions!=="string"||!b.instructions.trim()||b.instructions.length>50000||typeof b.dueAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(b.dueAt)||!Number.isFinite(Date.parse(b.dueAt))||!Number.isInteger(b.maxPoints)||b.maxPoints<1||b.maxPoints>10000||typeof b.published!=="boolean")return reply(400,{error:"Invalid assignment"});
 const rows=await ctx.sql`SELECT assessment.create_assignment(${ctx.a.issuer},${ctx.a.subject},${b.classId}::uuid,${b.moduleId}::bigint,${b.title},${b.instructions},${b.dueAt}::timestamptz,${b.maxPoints},${b.published})::text AS assignment_id`;return reply(201,{assignmentId:rows[0].assignment_id});}catch(e){const code=(e as {code?:string}).code;if(code==="42501")return reply(403,{error:"Forbidden"});if(code==="23505")return reply(409,{error:"Already submitted"});if(code==="22023"||code==="23514"||code==="22008")return reply(400,{error:"Invalid data or deadline passed"});return reply(503,{error:"Unavailable"});}
}

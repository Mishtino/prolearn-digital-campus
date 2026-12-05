import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
async function access(){
 const url=process.env.GRADE_REVIEW_DATABASE_URL;
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_GRADE_CORRECTIONS_ENABLED!=="true"||!url)return {ok:false,response:reply(503,{error:"Unavailable"})} as const;
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const actor=token?await verifyAdminSession(token):null;
 if(!actor)return {ok:false,response:reply(403,{error:"Forbidden"})} as const;
 return {ok:true,actor,sql:neon(url)} as const;
}
export async function GET(){
 const ctx=await access();if(!ctx.ok)return ctx.response;
 try{const corrections=await ctx.sql`SELECT correction_id::text,assignment_title,student_number,original_points,proposed_points,original_feedback,proposed_feedback,reason,status,requested_at,reviewed_at,review_reason FROM assessment.admin_grade_corrections(${ctx.actor.issuer},${ctx.actor.subject})`;return reply(200,{corrections});}catch{return reply(503,{error:"Unavailable"});}
}
export async function POST(request:Request){
 const origin=process.env.PROLEARN_PORTAL_ORIGIN;
 if(!origin||request.headers.get("origin")!==origin||request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply(403,{error:"Forbidden"});
 const ctx=await access();if(!ctx.ok)return ctx.response;
 let b;try{const raw=await request.text();if(raw.length>16000)return reply(413,{error:"Too large"});b=JSON.parse(raw);}catch{return reply(400,{error:"Invalid JSON"});}
 if(!b||typeof b.id!=="string"||!/^[1-9][0-9]{0,18}$/.test(b.id)||BigInt(b.id)>BigInt("9223372036854775807")||typeof b.approve!=="boolean"||typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>2000)return reply(400,{error:"Invalid review"});
 try{await ctx.sql`SELECT assessment.review_grade_correction(${ctx.actor.issuer},${ctx.actor.subject},${b.id}::bigint,${b.approve},${b.reason})`;return reply(200,{reviewed:true});}catch(e){const code=(e as {code?:string}).code;return code==="42501"?reply(403,{error:"Forbidden"}):code==="40001"?reply(409,{error:"Request already reviewed or grade changed"}):code==="22023"?reply(400,{error:"Invalid review"}):reply(503,{error:"Unavailable"});}
}

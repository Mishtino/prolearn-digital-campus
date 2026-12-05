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
 const url=process.env.ASSIGNMENT_STUDENT_DATABASE_URL;
 if(process.env.PROLEARN_STUDENT_LOGIN_ENABLED!=="true"||process.env.PROLEARN_ASSIGNMENTS_ENABLED!=="true"||process.env.PROLEARN_GRADING_ENABLED!=="true"||!url)return {ok:false,response:reply(503,{error:"Unavailable"})} as const;
 const token=(await cookies()).get("__Host-prolearn-student")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeStudent(a))return {ok:false,response:reply(403,{error:"Forbidden"})} as const;
 return {ok:true,a,sql:neon(url)} as const;
}
export async function GET(request:Request){
 const ctx=await access();if(!ctx.ok)return ctx.response;
 const p=new URL(request.url).searchParams;
 try{const c=p.get("classId"),m=p.get("moduleId");if(!uuid(c)||!id(m))return reply(400,{error:"Invalid allocation"});const grades=await ctx.sql`SELECT assignment_id::text,title,points,max_points,feedback,released_at FROM assessment.my_assignment_grades(${ctx.a.issuer},${ctx.a.subject},${c}::uuid,${m}::bigint)`;return reply(200,{grades});}catch(e){return (e as {code?:string}).code==="42501"?reply(403,{error:"Forbidden"}):reply(503,{error:"Unavailable"});}
}

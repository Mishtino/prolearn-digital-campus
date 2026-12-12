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
 if(process.env.PROLEARN_LECTURER_ENABLED!=="true"||process.env.PROLEARN_ASSIGNMENTS_ENABLED!=="true"||process.env.PROLEARN_GRADING_ENABLED!=="true"||!url)return {ok:false,response:reply(503,{error:"Unavailable"})} as const;
 const token=(await cookies()).get("__Host-prolearn-lecturer")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeLecturer(a))return {ok:false,response:reply(403,{error:"Forbidden"})} as const;
 return {ok:true,a,sql:neon(url)} as const;
}
export async function GET(request:Request){
 const ctx=await access();if(!ctx.ok)return ctx.response;
 const p=new URL(request.url).searchParams;
 try{const a=p.get("assignmentId");if(!id(a))return reply(400,{error:"Invalid assignment"});const submissions=await ctx.sql`SELECT * FROM assessment.marking_queue(${ctx.a.issuer},${ctx.a.subject},${a}::bigint)`;return reply(200,{submissions});}catch(e){return (e as {code?:string}).code==="42501"?reply(403,{error:"Forbidden"}):reply(503,{error:"Unavailable"});}
}

export async function POST(request:Request){
 const origin=process.env.PROLEARN_APP_ORIGIN;
 if(!origin||request.headers.get("origin")!==origin||request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply(403,{error:"Forbidden"});
 const ctx=await access();if(!ctx.ok)return ctx.response;
 let b;try{const raw=await request.text();if(raw.length>125000)return reply(413,{error:"Too large"});b=JSON.parse(raw);}catch{return reply(400,{error:"Invalid JSON"});}
 if(!b||!id(b.assignmentId)||!uuid(b.studentId)||!Number.isInteger(b.points)||b.points<0||b.points>10000||typeof b.feedback!=="string"||b.feedback.length>20000||!(b.revision===null||(Number.isInteger(b.revision)&&b.revision>0&&b.revision<2147483647))||typeof b.release!=="boolean")return reply(400,{error:"Invalid grade"});
 try{if(b.action==="correct"){if(process.env.PROLEARN_GRADE_CORRECTIONS_ENABLED!=="true")return reply(503,{error:"Unavailable"});if(b.revision===null||typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>2000)return reply(400,{error:"Invalid correction"});const corrections=await ctx.sql`SELECT assessment.request_grade_correction(${ctx.a.issuer},${ctx.a.subject},${b.assignmentId}::bigint,${b.studentId}::uuid,${b.revision}::integer,${b.points},${b.feedback},${b.reason})::text AS id`;return reply(201,{correctionId:corrections[0].id});}const rows=await ctx.sql`SELECT assessment.save_assignment_grade(${ctx.a.issuer},${ctx.a.subject},${b.assignmentId}::bigint,${b.studentId}::uuid,${b.points},${b.feedback},${b.revision}::integer,${b.release}) AS revision`;return reply(200,{revision:rows[0].revision});}catch(e){const code=(e as {code?:string}).code;return code==="42501"?reply(403,{error:"Forbidden"}):(code==="40001"||code==="23505")?reply(409,{error:"Grade changed or released"}):code==="22023"?reply(400,{error:"Invalid marks or release before deadline"}):reply(503,{error:"Unavailable"});}
}

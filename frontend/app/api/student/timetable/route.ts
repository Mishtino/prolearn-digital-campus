import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeStudent} from "../../../../lib/student-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
 if(process.env.PROLEARN_STUDENT_LOGIN_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-student")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeStudent(a))return reply(403,{error:"Forbidden"});
 const url=process.env.IDENTITY_RESOLVER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 const week=new URL(request.url).searchParams.get("week");
 if(!week||!/^\d{4}-\d{2}-\d{2}$/.test(week))return reply(400,{error:"Invalid date"});
 const start=new Date(week+"T00:00:00+02:00");if(!Number.isFinite(start.getTime()))return reply(400,{error:"Invalid date"});
 const end=new Date(start.getTime()+7*86400000);
 try{const sql=neon(url);const sessions=await sql`SELECT * FROM teaching.resolve_student_timetable(${a.issuer},${a.subject},${start.toISOString()}::timestamptz,${end.toISOString()}::timestamptz)`;return reply(200,{sessions});}catch{return reply(503,{error:"Unavailable"});}
}

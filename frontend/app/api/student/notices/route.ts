import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeStudent} from "../../../../lib/student-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(){
 if(process.env.PROLEARN_STUDENT_LOGIN_ENABLED!=="true"||process.env.PROLEARN_NOTICE_FEED_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-student")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeStudent(a))return reply(403,{error:"Forbidden"});
 const url=process.env.NOTICE_READER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const sql=neon(url);const notices=await sql`SELECT * FROM teaching.resolve_published_notices(${a.issuer},${a.subject})`;return reply(200,{notices});}catch{return reply(503,{error:"Unavailable"});}
}

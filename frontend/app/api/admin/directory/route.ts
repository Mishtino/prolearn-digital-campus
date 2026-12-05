import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const identity=token?await verifyAdminSession(token):null;
 if(!identity)return reply(403,{error:"Forbidden"});
 const after=new URL(request.url).searchParams.get("after")??"";
 if(after.length>100)return reply(400,{error:"Invalid cursor"});
 const url=process.env.ADMIN_READER_DATABASE_URL;
 if(!url)return reply(503,{error:"Unavailable"});
 try{const sql=neon(url);const rows=await sql`SELECT student_number,enrolment_count::text FROM student_records.admin_student_directory(${identity.issuer},${identity.subject},${after})`;return reply(200,{students:rows,next:rows.length===50?rows[49].student_number:null});}catch{return reply(503,{error:"Unavailable"});}
}

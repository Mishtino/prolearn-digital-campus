import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_ENROLMENT_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,{error:"Forbidden"});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415,{error:"JSON required"});
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const a=token?await verifyAdminSession(token):null;if(!a)return reply(403,{error:"Forbidden"});
 const url=process.env.ENROLMENT_WRITER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const raw=await request.text();if(raw.length>2048)return reply(413,{error:"Too large"});const d=JSON.parse(raw);const sql=neon(url);
 if(d?.action==="enrol"&&typeof d.studentNumber==="string"&&/^[A-Z0-9-]{4,32}$/.test(d.studentNumber)&&typeof d.programmeId==="string"&&/^\d{1,18}$/.test(d.programmeId)){const rows=await sql`SELECT student_records.admin_enrol(${a.issuer},${a.subject},${d.studentNumber},${d.programmeId}::bigint) AS id`;return reply(201,{id:rows[0].id,status:"pending"});}
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(d?.action==="status"&&typeof d.enrolmentId==="string"&&uuid.test(d.enrolmentId)&&typeof d.expected==="string"&&typeof d.next==="string"&&["pending","active","suspended"].includes(d.expected)&&["active","suspended","completed","withdrawn"].includes(d.next)){const rows=await sql`SELECT student_records.admin_enrolment_status(${a.issuer},${a.subject},${d.enrolmentId}::uuid,${d.expected},${d.next}) AS changed`;return rows[0]?.changed===true?reply(200,{saved:true}):reply(409,{error:"Status changed or enrolment missing"});}
 if(d?.action==="roster"&&typeof d.classId==="string"&&uuid.test(d.classId)&&typeof d.enrolmentId==="string"&&uuid.test(d.enrolmentId)){await sql`SELECT teaching.admin_add_roster(${a.issuer},${a.subject},${d.classId}::uuid,${d.enrolmentId}::uuid)`;return reply(200,{saved:true});}
 return reply(400,{error:"Invalid request"});}catch{return reply(400,{error:"Operation failed"});}
}

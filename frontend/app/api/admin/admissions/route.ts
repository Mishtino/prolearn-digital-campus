import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
async function actor(){const token=(await cookies()).get("__Host-prolearn-admin")?.value;return token?verifyAdminSession(token):null;}
export async function GET(){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const a=await actor();if(!a)return reply(403,{error:"Forbidden"});
 const url=process.env.ADMIN_READER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const sql=neon(url);const applications=await sql`SELECT application_id,programme_id::text,cycle_id::text,status,created_at FROM admissions.admin_queue(${a.issuer},${a.subject})`;return reply(200,{applications,enabled:process.env.PROLEARN_ADMISSIONS_REVIEW_ENABLED==="true"});}catch{return reply(503,{error:"Unavailable"});}
}
export async function POST(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_ADMISSIONS_REVIEW_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,{error:"Forbidden"});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415,{error:"JSON required"});
 const a=await actor();if(!a)return reply(403,{error:"Forbidden"});
 const url=process.env.ADMISSIONS_WRITER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const raw=await request.text();if(raw.length>1024)return reply(413,{error:"Too large"});const d=JSON.parse(raw);
 if(!d||typeof d.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.id)||!((d.expected==="submitted"&&d.next==="under_review")||(d.expected==="under_review"&&["accepted","rejected"].includes(d.next))))return reply(400,{error:"Invalid decision"});
 const sql=neon(url);const rows=await sql`SELECT admissions.admin_decide(${a.issuer},${a.subject},${d.id}::uuid,${d.expected},${d.next}) AS changed`;return rows[0]?.changed===true?reply(200,{saved:true}):reply(409,{error:"Application changed"});
 }catch{return reply(400,{error:"Decision failed"});}
}

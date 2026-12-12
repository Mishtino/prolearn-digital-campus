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
 try{const sql=neon(url);const lecturers=await sql`SELECT lecturer_id,assigned_classes::text FROM teaching.admin_lecturers(${a.issuer},${a.subject})`;const classes=await sql`SELECT * FROM teaching.admin_classes(${a.issuer},${a.subject})`;return reply(200,{lecturers,classes,allocationEnabled:process.env.PROLEARN_CLASS_ALLOCATION_ENABLED==="true"});}catch{return reply(503,{error:"Unavailable"});}
}
export async function POST(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_CLASS_ALLOCATION_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,{error:"Forbidden"});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415,{error:"JSON required"});
 const a=await actor();if(!a)return reply(403,{error:"Forbidden"});
 const url=process.env.CLASS_ALLOCATOR_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const raw=await request.text();if(raw.length>1024)return reply(413,{error:"Too large"});const d=JSON.parse(raw);const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;if(!d||typeof d.classId!=="string"||typeof d.lecturerId!=="string"||!uuid.test(d.classId)||!uuid.test(d.lecturerId))return reply(400,{error:"Invalid allocation"});const sql=neon(url);await sql`SELECT teaching.admin_allocate_lecturer(${a.issuer},${a.subject},${d.classId}::uuid,${d.lecturerId}::uuid)`;return reply(200,{saved:true});}catch{return reply(400,{error:"Allocation failed"});}
}

import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
async function actor(){const token=(await cookies()).get("__Host-prolearn-admin")?.value;return token?verifyAdminSession(token):null;}
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const date=(v:unknown):v is string=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v));
export async function GET(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const a=await actor();if(!a)return reply(403,{error:"Forbidden"});
 const url=process.env.ADMIN_READER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 const q=new URL(request.url).searchParams;const start=q.get("start"),end=q.get("end");
 if(!date(start)||!date(end)||Date.parse(end)<=Date.parse(start)||Date.parse(end)-Date.parse(start)>31*86400000)return reply(400,{error:"Invalid range"});
 try{const sql=neon(url);const sessions=await sql`SELECT * FROM teaching.admin_timetable(${a.issuer},${a.subject},${start}::timestamptz,${end}::timestamptz)`;return reply(200,{sessions,enabled:process.env.PROLEARN_TIMETABLE_ENABLED==="true"});}catch{return reply(503,{error:"Unavailable"});}
}
export async function POST(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_TIMETABLE_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,{error:"Forbidden"});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415,{error:"JSON required"});
 const a=await actor();if(!a)return reply(403,{error:"Forbidden"});
 const url=process.env.TIMETABLE_WRITER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const raw=await request.text();if(raw.length>2048)return reply(413,{error:"Too large"});const d=JSON.parse(raw);const sql=neon(url);
 if(d?.action==="reschedule"&&uuid(d.sessionId)&&date(d.expectedStart)&&date(d.start)&&date(d.end)&&Date.parse(d.start)>Date.now()&&Date.parse(d.end)>Date.parse(d.start)&&Date.parse(d.end)-Date.parse(d.start)<=43200000){const rows=await sql`SELECT teaching.admin_reschedule_session(${a.issuer},${a.subject},${d.sessionId}::uuid,${d.expectedStart}::timestamptz,${d.start}::timestamptz,${d.end}::timestamptz) AS changed`;return rows[0]?.changed?reply(200,{changed:true}):reply(409,{error:"Session changed or no longer eligible"});}
 if(d?.action==="cancel"&&uuid(d.sessionId)){const rows=await sql`SELECT teaching.admin_cancel_session(${a.issuer},${a.subject},${d.sessionId}::uuid) AS cancelled`;return rows[0]?.cancelled?reply(200,{cancelled:true}):reply(409,{error:"Session no longer eligible for cancellation"});}
 if(d?.action==="room"&&typeof d.code==="string"&&/^[A-Z0-9-]{2,32}$/.test(d.code)&&Number.isInteger(d.capacity)&&d.capacity>=1&&d.capacity<=10000){const rows=await sql`SELECT teaching.admin_create_room(${a.issuer},${a.subject},${d.code},${d.capacity}::integer) AS id`;return reply(201,{id:rows[0].id});}
 if(d?.action==="session"&&uuid(d.classId)&&uuid(d.lecturerId)&&uuid(d.roomId)&&date(d.start)&&date(d.end)&&Date.parse(d.end)>Date.parse(d.start)&&Date.parse(d.end)-Date.parse(d.start)<=43200000){const rows=await sql`SELECT teaching.admin_schedule(${a.issuer},${a.subject},${d.classId}::uuid,${d.lecturerId}::uuid,${d.roomId}::uuid,${d.start}::timestamptz,${d.end}::timestamptz) AS id`;return reply(201,{id:rows[0].id});}
 return reply(400,{error:"Invalid request"});}catch{return reply(400,{error:"Scheduling or registration failed"});}
}

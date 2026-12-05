import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function validDate(v:unknown):v is string{if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;}
export async function POST(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_NOTICES_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,{error:"Forbidden"});
 if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply(415,{error:"JSON required"});
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const actor=token?await verifyAdminSession(token):null;
 if(!actor)return reply(403,{error:"Forbidden"});
 const url=process.env.NOTICE_WRITER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 let data;
 try{const reader=request.body?.getReader();if(!reader)return reply(400,{error:"Missing body"});const decoder=new TextDecoder("utf-8",{fatal:true});let size=0,raw="";while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>16384){await reader.cancel();return reply(413,{error:"Too large"});}raw+=decoder.decode(chunk.value,{stream:true});}raw+=decoder.decode();data=JSON.parse(raw);}catch{return reply(400,{error:"Invalid JSON"});}
 try{const sql=neon(url);
 if(data?.action==="create"&&typeof data.title==="string"&&data.title.trim().length>=1&&data.title.trim().length<=120&&typeof data.body==="string"&&data.body.trim().length>=1&&data.body.trim().length<=2000&&["Announcement","Academic event","Examination","Deadline"].includes(data.category)&&(data.date===null||validDate(data.date))){
 const rows=await sql`SELECT teaching.admin_create_notice(${actor.issuer},${actor.subject},${data.title.trim()},${data.body.trim()},${data.category},${data.date}::date) AS id`;return reply(201,{id:rows[0].id});}
 if(data?.action==="publish"&&uuid(data.id)){
 if(process.env.PROLEARN_NOTICE_PUBLICATION_ENABLED!=="true")return reply(503,{error:"Publication disabled"});
 const rows=await sql`SELECT teaching.admin_publish_notice(${actor.issuer},${actor.subject},${data.id}::uuid) AS published`;return rows[0]?.published?reply(200,{published:true}):reply(409,{error:"Notice unavailable or already published"});}
 return reply(400,{error:"Invalid request"});}catch{return reply(503,{error:"Notice operation unavailable"});}
}

export async function GET(){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_NOTICES_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const actor=token?await verifyAdminSession(token):null;
 if(!actor)return reply(403,{error:"Forbidden"});
 const url=process.env.NOTICE_WRITER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const sql=neon(url);const notices=await sql`SELECT * FROM teaching.admin_list_notices(${actor.issuer},${actor.subject},NULL::timestamptz)`;return reply(200,{notices,publicationEnabled:process.env.PROLEARN_NOTICE_PUBLICATION_ENABLED==="true"});}catch{return reply(503,{error:"Unavailable"});}
}

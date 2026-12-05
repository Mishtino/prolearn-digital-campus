import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_CLASS_ALLOCATION_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,{error:"Forbidden"});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415,{error:"JSON required"});
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const a=token?await verifyAdminSession(token):null;if(!a)return reply(403,{error:"Forbidden"});
 const url=process.env.CLASS_ALLOCATOR_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const raw=await request.text();if(raw.length>2048)return reply(413,{error:"Too large"});const d=JSON.parse(raw);
 if(!d||typeof d.programmeId!=="string"||!/^\d{1,18}$/.test(d.programmeId)||typeof d.code!=="string"||!/^[A-Z0-9][A-Z0-9-]{1,31}$/.test(d.code)||typeof d.title!=="string"||d.title.trim().length<2||d.title.trim().length>160)return reply(400,{error:"Invalid class"});
 const sql=neon(url);const rows=await sql`SELECT teaching.admin_create_class(${a.issuer},${a.subject},${d.programmeId}::bigint,${d.code},${d.title}) AS id`;return reply(201,{id:rows[0].id});
 }catch{return reply(400,{error:"Class creation failed"});}
}

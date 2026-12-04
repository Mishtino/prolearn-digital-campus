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
 try{const sql=neon(url);const notices=await sql`SELECT * FROM teaching.resolve_published_notices(${a.issuer},${a.subject})`;const reads=await sql`SELECT * FROM teaching.resolve_notice_read_states(${a.issuer},${a.subject})`;return reply(200,{notices,reads});}catch{return reply(503,{error:"Unavailable"});}
}

export async function POST(request:Request){
 if(process.env.PROLEARN_STUDENT_LOGIN_ENABLED!=="true"||process.env.PROLEARN_NOTICE_FEED_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,{error:"Forbidden"});
 const token=(await cookies()).get("__Host-prolearn-student")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeStudent(a))return reply(403,{error:"Forbidden"});
 const url=process.env.NOTICE_READER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 if(request.headers.get("content-type")?.split(";")[0].trim()!=="application/json")return reply(415,{error:"JSON required"});
 let id:unknown;
 try{const reader=request.body?.getReader();if(!reader)return reply(400,{error:"Missing body"});let raw="",size=0;const decoder=new TextDecoder();while(true){const c=await reader.read();if(c.done)break;size+=c.value.byteLength;if(size>1024){await reader.cancel();return reply(413,{error:"Too large"});}raw+=decoder.decode(c.value,{stream:true});}id=JSON.parse(raw+decoder.decode()).id;}catch{return reply(400,{error:"Invalid request"});}
 if(typeof id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return reply(400,{error:"Invalid notice"});
 try{const sql=neon(url);const rows=await sql`SELECT teaching.mark_notice_read(${a.issuer},${a.subject},${id}::uuid) AS marked`;return rows[0]?.marked?reply(200,{marked:true}):reply(404,{error:"Notice unavailable"});}catch{return reply(503,{error:"Unavailable"});}
}

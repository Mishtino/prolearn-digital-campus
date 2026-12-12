import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeLecturer} from "../../../../lib/lecturer-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(){
 if(process.env.PROLEARN_LECTURER_ENABLED!=="true"||process.env.PROLEARN_LEARNING_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-lecturer")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeLecturer(a))return reply(403,{error:"Forbidden"});
 const url=process.env.LEARNING_READER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const sql=neon(url);const modules=await sql`SELECT class_id,module_id::text,code,title,credits FROM learning.resolve_my_modules(${a.issuer},${a.subject},'lecturer')`;return reply(200,{modules});}catch{return reply(503,{error:"Unavailable"});}
}


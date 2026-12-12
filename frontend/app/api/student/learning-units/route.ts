import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeStudent} from "../../../../lib/student-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
 if(process.env.PROLEARN_STUDENT_LOGIN_ENABLED!=="true"||process.env.PROLEARN_LEARNING_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-student")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeStudent(a))return reply(403,{error:"Forbidden"});
 const params=new URL(request.url).searchParams;
 const classId=params.get("classId"),moduleId=params.get("moduleId");
 if(!classId||!moduleId||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(classId)||! /^[1-9][0-9]{0,18}$/.test(moduleId)||BigInt(moduleId)>BigInt("9223372036854775807"))return reply(400,{error:"Invalid allocation"});
 const url=process.env.LEARNING_READER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 try{const sql=neon(url);const units=await sql`SELECT unit_id::text,position,title,content FROM learning.resolve_my_units(${a.issuer},${a.subject},'student',${classId}::uuid,${moduleId}::bigint)`;return reply(200,{units});}catch{return reply(503,{error:"Unavailable"});}
}

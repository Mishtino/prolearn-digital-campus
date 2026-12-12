import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeLecturer} from "../../../../lib/lecturer-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
 const url=process.env.LEARNING_ANALYTICS_DATABASE_URL;
 if(process.env.PROLEARN_LECTURER_ENABLED!=="true"||process.env.PROLEARN_LEARNING_ENABLED!=="true"||process.env.PROLEARN_LEARNING_ANALYTICS_ENABLED!=="true"||!url)return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-lecturer")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeLecturer(a))return reply(403,{error:"Forbidden"});
 const p=new URL(request.url).searchParams,c=p.get("classId"),m=p.get("moduleId");
 if(!c||!m||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)||!/^[1-9][0-9]{0,18}$/.test(m)||BigInt(m)>BigInt("9223372036854775807"))return reply(400,{error:"Invalid allocation"});
 try{const sql=neon(url);const students=await sql`SELECT student_number,completed,total FROM learning.class_unit_progress(${a.issuer},${a.subject},${c}::uuid,${m}::bigint)`;return reply(200,{students});}catch(e){return (e as {code?:string}).code==="42501"?reply(403,{error:"Forbidden"}):reply(503,{error:"Unavailable"});}
}

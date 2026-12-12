import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeLecturer,assignedClasses} from "../../../../lib/lecturer-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
 if(process.env.PROLEARN_LECTURER_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-lecturer")?.value;
 const identity=token?await verifyAccessToken(token):null;
 if(!identity||!await authorizeLecturer(identity))return reply(403,{error:"Forbidden"});
 const classId=new URL(request.url).searchParams.get("classId");
 if(!classId||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(classId))return reply(400,{error:"Invalid class"});
 try{
 if(!(await assignedClasses(identity)).some(c=>c.class_id===classId))return reply(404,{error:"Class not found"});
 const url=process.env.LECTURER_READER_DATABASE_URL;if(!url)return reply(503,{error:"Unavailable"});
 const sql=neon(url);
 const roster=await sql`SELECT enrolment_id,student_number FROM teaching.resolve_class_roster(${identity.issuer},${identity.subject},${classId}::uuid)`;
 return reply(200,{roster});
 }catch{return reply(503,{error:"Unavailable"});}
}

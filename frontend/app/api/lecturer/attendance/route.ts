import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {recordAttendance} from "../../../../lib/lecturer-attendance";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeLecturer} from "../../../../lib/lecturer-access";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request){
 if(process.env.PROLEARN_LECTURER_ENABLED!=="true"||process.env.PROLEARN_ATTENDANCE_ENABLED!=="true")return reply(503,{error:"Unavailable"});
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,{error:"Forbidden"});
 if(!request.headers.get("content-type")?.startsWith("application/json"))return reply(415,{error:"JSON required"});
 const token=(await cookies()).get("__Host-prolearn-lecturer")?.value;
 if(!token||!await authorizeLecturer(await verifyAccessToken(token)))return reply(403,{error:"Forbidden"});
 try{
 const raw=await request.text();if(raw.length>1024)return reply(413,{error:"Request too large"});
 const data=JSON.parse(raw);
 if(!data||!["classId","enrolmentId","date","status"].every(k=>typeof data[k]==="string"))return reply(400,{error:"Invalid request"});
 await recordAttendance(token,data.classId,data.enrolmentId,data.date,data.status);
 return reply(200,{saved:true});
 }catch{return reply(400,{error:"Attendance could not be recorded"});}
}

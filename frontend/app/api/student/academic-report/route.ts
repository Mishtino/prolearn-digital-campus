import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeStudent} from "../../../../lib/student-access";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers});
export async function GET(request:Request){
 const url=process.env.ASSIGNMENT_STUDENT_DATABASE_URL;
 if(process.env.PROLEARN_STUDENT_LOGIN_ENABLED!=="true"||process.env.PROLEARN_ASSIGNMENTS_ENABLED!=="true"||process.env.PROLEARN_GRADING_ENABLED!=="true"||process.env.PROLEARN_ACADEMIC_REPORTS_ENABLED!=="true"||!url)return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-student")?.value;
 const a=token?await verifyAccessToken(token):null;
 if(!a||!await authorizeStudent(a))return reply(403,{error:"Forbidden"});
 const format=new URL(request.url).searchParams.get("format");
 if(format!==null&&format!=="csv")return reply(400,{error:"Invalid format"});
 try{
 const sql=neon(url);
 const results=await sql`SELECT class_id::text,class_code,module_id::text,module_code,module_title,assignment_id::text,assignment_title,points,max_points,released_at FROM assessment.my_academic_report(${a.issuer},${a.subject})`;
 if(format!=="csv")return reply(200,{results});
 const columns=["class_code","module_code","module_title","assignment_title","points","max_points","released_at"] as const;
 const csv=[["Unofficial assessment report — active modules only"],columns,...results.map(r=>columns.map(k=>r[k]))].map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n";
 return new Response("\uFEFF"+csv,{headers:{...headers,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="prolearn-assessment-report.csv"'}});
 }catch{return reply(503,{error:"Report unavailable"});}
}
function csvCell(value:unknown){
 let s=value instanceof Date?value.toISOString():String(value??"");
 // Protect spreadsheet consumers from formulas, including leading whitespace/control characters.
 if(typeof value==="string"&&/^[\s\u0000-\u001f]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}

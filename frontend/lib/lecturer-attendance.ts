import "server-only";
import {neon} from "@neondatabase/serverless";
import {verifyAccessToken} from "./verify-identity";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function recordAttendance(token:string,classId:string,enrolmentId:string,date:string,status:string){
 if(process.env.PROLEARN_ATTENDANCE_ENABLED!=="true")throw new Error("Unavailable");
 const identity=await verifyAccessToken(token);
 if(!identity)throw new Error("Forbidden");
 if(!uuid.test(classId)||!uuid.test(enrolmentId)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!["present","absent","late"].includes(status))throw new Error("Invalid attendance");
 const url=process.env.ATTENDANCE_WRITER_DATABASE_URL;
 if(!url)throw new Error("Unavailable");
 const sql=neon(url);
 await sql`SELECT teaching.record_attendance(${identity.issuer},${identity.subject},${classId}::uuid,${enrolmentId}::uuid,${date}::date,${status})`;
}

import "server-only";
import { neon } from "@neondatabase/serverless";
import type { VerifiedIdentity } from "./student-access";
export type StudentProfile = { studentNumber: string; enrolments: {programmeId:string;status:string}[] };
export async function loadStudentProfile(identity: VerifiedIdentity): Promise<StudentProfile|null> {
 const url=process.env.IDENTITY_RESOLVER_DATABASE_URL;
 if(!url || !identity.issuer || !identity.subject)return null;
 const sql=neon(url);
 const rows=await sql`SELECT student_number, programme_id::text AS programme_id, enrolment_status FROM student_records.resolve_self_profile(${identity.issuer},${identity.subject})`;
 if(!rows.length)return null;
 return {studentNumber:String(rows[0].student_number),enrolments:rows.filter(r=>r.programme_id!==null).map(r=>({programmeId:String(r.programme_id),status:String(r.enrolment_status)}))};
}

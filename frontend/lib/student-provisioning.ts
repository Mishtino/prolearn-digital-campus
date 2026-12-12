import "server-only";
import { neon } from "@neondatabase/serverless";
import { authorizeAdministrator } from "./admin-access";
import type { VerifiedIdentity } from "./student-access";

// The student identity must be verified by the trusted provider adapter,
// never accepted directly from a browser or registration form.
export async function provisionVerifiedStudent(
 administrator: VerifiedIdentity,
 student: VerifiedIdentity,
 studentNumber: string
): Promise<string> {
 if(process.env.PROLEARN_PROVISIONING_ENABLED !== "true") throw new Error("Provisioning disabled");
 if(!await authorizeAdministrator(administrator)) throw new Error("Forbidden");
 if(student.issuer !== administrator.issuer || !student.subject || !/^[A-Z0-9-]{4,32}$/.test(studentNumber))
  throw new Error("Invalid student record");
 const url=process.env.STUDENT_PROVISIONER_DATABASE_URL;
 if(!url)throw new Error("Provisioning unavailable");
 const sql=neon(url);
 const rows=await sql`SELECT student_records.provision_student(${administrator.issuer},${administrator.subject},${student.issuer},${student.subject},${studentNumber}) AS student_id`;
 if(typeof rows[0]?.student_id!=="string")throw new Error("Provisioning unsuccessful");
 return rows[0].student_id;
}

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("grading endpoints enforce role boundaries",()=>{
 const l=read("../app/api/lecturer/assignment-grades/route.ts"),s=read("../app/api/student/assignment-grades/route.ts");
 for(const t of ["verifyAccessToken(token)","authorizeLecturer(a)","assessment.save_assignment_grade",'request.headers.get("origin")!==origin',"private, no-store"])assert.ok(l.includes(t),t);
 for(const t of ["verifyAccessToken(token)","authorizeStudent(a)","assessment.my_assignment_grades","private, no-store"])assert.ok(s.includes(t),t);
 assert.doesNotMatch(s,/export async function (POST|PATCH|PUT|DELETE)/);
});
test("grading interfaces remain role scoped",()=>{
 const a=read("../components/Assignments.tsx");
 assert.ok(a.includes('role==="student"&&<StudentGradebook'));
 assert.ok(a.includes('role==="lecturer"&&a.published&&<MarkingQueue'));
 assert.ok(read("../components/MarkingQueue.tsx").includes("revision:row.revision"));
});

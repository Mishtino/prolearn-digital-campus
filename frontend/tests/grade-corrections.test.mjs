import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("grade correction requires separate lecturer and administrator operations",()=>{
 const l=read("../app/api/lecturer/assignment-grades/route.ts"),a=read("../app/api/admin/grade-corrections/route.ts");
 for(const t of ["authorizeLecturer(a)","assessment.request_grade_correction","PROLEARN_GRADE_CORRECTIONS_ENABLED"])assert.ok(l.includes(t),t);
 for(const t of ["verifyAdminSession(token)","assessment.review_grade_correction","GRADE_REVIEW_DATABASE_URL",'request.headers.get("origin")!==origin',"private, no-store"])assert.ok(a.includes(t),t);
 assert.ok(read("../components/AdminWorkspace.tsx").includes("!demo&&<AdminGradeCorrections"));
});
test("released grades use correction request rather than ordinary editing",()=>{
 const s=read("../components/MarkingQueue.tsx");
 assert.ok(s.includes('action:"correct"'));
 assert.ok(s.includes("Reason for correction"));
 assert.ok(s.includes("Awaiting administrator review"));
});

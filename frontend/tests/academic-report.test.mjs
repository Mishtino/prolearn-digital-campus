import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("academic reports use verified student identity and private downloads",()=>{
 const s=read("../app/api/student/academic-report/route.ts");
 for(const t of ["verifyAccessToken(token)","authorizeStudent(a)","assessment.my_academic_report","private, no-store","Content-Disposition","csvCell","PROLEARN_ACADEMIC_REPORTS_ENABLED"])assert.ok(s.includes(t),t);
 assert.doesNotMatch(s,/export async function (POST|PUT|PATCH|DELETE)/);
});
test("report accurately labels partial academic results",()=>{
 const s=read("../components/AcademicReport.tsx");
 assert.ok(s.includes("not a transcript, GPA or final module grade"));
 assert.ok(s.includes("Not a weighted module grade"));
 assert.ok(s.includes("format=csv"));
 assert.ok(read("../app/student/account/page.tsx").includes("<AcademicReport/>"));
});

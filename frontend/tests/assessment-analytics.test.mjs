import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("assessment analytics is a private lecturer-only read endpoint",()=>{
 const s=read("../app/api/lecturer/assessment-analytics/route.ts");
 for(const t of ["verifyAccessToken(token)","authorizeLecturer(a)","assessment.module_performance","private, no-store"])assert.ok(s.includes(t),t);
 assert.doesNotMatch(s,/export async function (POST|PUT|PATCH|DELETE)/);
});
test("assessment dashboard distinguishes missing submissions and released results",()=>{
 const s=read("../components/AssessmentAnalytics.tsx");
 assert.ok(s.includes("Missing submissions are not zero marks"));
 assert.ok(s.includes("released results only"));
 assert.ok(s.includes("not institutional pass classifications"));
 assert.ok(read("../components/Assignments.tsx").includes('role==="lecturer"&&<AssessmentAnalytics'));
});

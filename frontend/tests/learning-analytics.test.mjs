import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("lecturer analytics requires verified lecturer identity and private response",()=>{
 const s=read("../app/api/lecturer/learning-analytics/route.ts");
 for(const token of ["verifyAccessToken(token)","authorizeLecturer(a)","learning.class_unit_progress","private, no-store","LEARNING_ANALYTICS_DATABASE_URL","PROLEARN_LEARNING_ANALYTICS_ENABLED"])assert.ok(s.includes(token),token);
 assert.doesNotMatch(s,/export async function (POST|PUT|DELETE|PATCH)/);
});
test("analytics is lecturer only and excludes unmeasurable progress",()=>{
 const s=read("../components/PersonalModules.tsx"),a=read("../components/LecturerAnalytics.tsx");
 assert.ok(s.includes('role==="lecturer"&&<LecturerAnalytics'));
 assert.ok(a.includes("rows.filter(r=>r.total>0)"));
 assert.ok(a.includes("r.completed/r.total<0.5"));
 assert.ok(a.includes("not grades or attendance"));
});

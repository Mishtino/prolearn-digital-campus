import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("progress API derives identity from verified session and validates mutation origin",()=>{
 const s=read("../app/api/student/learning-progress/route.ts");
 for(const value of ["verifyAccessToken(token)","authorizeStudent(a)","PROLEARN_LEARNING_PROGRESS_ENABLED","LEARNING_PROGRESS_DATABASE_URL","learning.set_my_unit_completion","private, no-store",'request.headers.get("origin")!==expected'])assert.ok(s.includes(value),value);
 assert.doesNotMatch(s,/b\.(subject|issuer|principalId)/);
});
test("student progress is gated to student dashboard and waits for server confirmation",()=>{
 const s=read("../components/PersonalModules.tsx"),p=read("../components/StudentProgress.tsx");
 assert.ok(s.includes('role==="student"&&<StudentProgress'));
 assert.ok(p.includes("data.completed!==value"));
 assert.ok(p.includes("count/units.length*100"));
 assert.ok(p.includes("inFlight.current"));
});

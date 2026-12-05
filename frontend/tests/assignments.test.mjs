import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
for(const role of ["student","lecturer"])test(role+" assignment route verifies role and origin",()=>{
 const s=read("../app/api/"+role+"/assignments/route.ts");
 for(const token of ["verifyAccessToken(token)",role==="student"?"authorizeStudent(a)":"authorizeLecturer(a)",'request.headers.get("origin")!==origin',"private, no-store","assessment."+role+"_assignments"])assert.ok(s.includes(token),token);
 assert.doesNotMatch(s,/b\.(issuer|subject|principalId)/);
});
test("assignments are integrated and drafts are explicitly published",()=>{
 const s=read("../components/Assignments.tsx");
 assert.ok(s.includes("[published,setPublished]=useState(false)"));
 assert.ok(s.includes('action:"publish"'));
 assert.ok(s.includes("Submit final answer"));
 assert.doesNotMatch(s,/dangerouslySetInnerHTML/);
 assert.ok(read("../components/PersonalModules.tsx").includes("<Assignments role={role}"));
});

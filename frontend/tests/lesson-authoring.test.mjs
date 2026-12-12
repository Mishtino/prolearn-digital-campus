import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("authoring API enforces lecturer and origin boundaries",()=>{
 const s=read("../app/api/lecturer/lesson-authoring/route.ts");
 for(const token of ["authorizeLecturer(a)","verifyAccessToken(token)","origin!==expected","LEARNING_AUTHOR_DATABASE_URL","PROLEARN_LEARNING_AUTHORING_ENABLED","learning.save_lecturer_unit","private, no-store"])assert.ok(s.includes(token),token);
 assert.ok(s.includes('code==="40001"'));
});
test("lesson editor is lecturer-only and renders plain text",()=>{
 const s=read("../components/PersonalModules.tsx"),e=read("../components/LessonAuthoring.tsx");
 assert.ok(s.includes('role==="lecturer"&&<LessonAuthoring'));
 assert.ok(e.includes("revision:l.revision"));
 assert.ok(e.includes("Save draft"));
 assert.doesNotMatch(e,/dangerouslySetInnerHTML/);
});

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
for(const role of ["student","lecturer"])test(role+" learning unit route retains access boundaries",()=>{
 const source=read("../app/api/"+role+"/learning-units/route.ts");
 assert.match(source,/verifyAccessToken\(token\)/);
 assert.match(source,role==="student"?/authorizeStudent\(a\)/:/authorizeLecturer\(a\)/);
 assert.match(source,/PROLEARN_LEARNING_ENABLED/);
 assert.match(source,/private, no-store/);
 assert.ok(source.includes("'"+role+"'"));
 assert.match(source,/learning\.resolve_my_units/);
 assert.match(source,/return reply\(400/);
});
test("learning dashboard renders content as text",()=>{
 const source=read("../components/PersonalModules.tsx");
 assert.match(source,/learning-units\?/);
 assert.match(source,/\{u\.content\}/);
 assert.doesNotMatch(source,/dangerouslySetInnerHTML/);
});

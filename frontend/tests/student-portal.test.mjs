import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const page=readFileSync(new URL("../app/student/page.tsx",import.meta.url),"utf8");
const css=readFileSync(new URL("../app/student/portal.module.css",import.meta.url),"utf8");
test("student sections have matching navigation targets",()=>{for(const id of ["overview","courses","timetable","results","finance"]){assert.ok(page.includes('["'+id+'",'));assert.ok(page.includes('id="'+id+'"'));}});
test("demo boundaries are explicit",()=>{assert.match(page,/Synthetic records/);assert.match(page,/index: false/);assert.match(page,/No live balance/);assert.doesNotMatch(page,/fetch\(|process\.env/);});
test("mobile layout and progress indicators exist",()=>{assert.match(css,/@media\(max-width:720px\)/);assert.match(page,/<progress max=\{100\}/);});

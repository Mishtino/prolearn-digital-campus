import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const page=readFileSync(new URL("../app/lecturer/page.tsx",import.meta.url),"utf8");
const css=readFileSync(new URL("../app/lecturer/lecturer.module.css",import.meta.url),"utf8");
test("lecturer workspace contains all navigation targets",()=>{for(const id of ["overview","modules","schedule","attendance","assessments","resources"])assert.ok(page.includes('id="'+id+'"'));});
test("preview does not expose live records",()=>{assert.match(page,/Demonstration workspace/);assert.match(page,/index:false/);assert.doesNotMatch(page,/process\.env|fetch\(/);});
test("responsive and keyboard accessible styling",()=>{assert.match(css,/@media\(max-width:720px\)/);assert.match(css,/:focus-visible/);});

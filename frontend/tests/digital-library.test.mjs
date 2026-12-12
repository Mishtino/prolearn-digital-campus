import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("library is linked from student workspace",()=>assert.match(read("../app/student/page.tsx"),/href="\/student\/library"/));
test("library discloses preview limits and excludes indexing",()=>{const p=read("../app/student/library/page.tsx");assert.match(p,/Demonstration library/);assert.match(p,/index:false/);});
test("external resources use safe link attributes and local filtering",()=>{const p=read("../components/DigitalLibrary.tsx");assert.match(p,/rel="noopener noreferrer"/);assert.match(p,/resources\.filter/);assert.doesNotMatch(p,/fetch\(/);});

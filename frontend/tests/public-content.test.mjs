import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
const page=readFileSync(new URL("../app/page.tsx",import.meta.url),"utf8");
test("public page discloses pre-establishment status",()=>{assert.match(page,/Admissions are not open/);assert.match(page,/subject to registration, accreditation/);});
test("no payment or application forms in preview",()=>{assert.doesNotMatch(page,/<form\b/);});

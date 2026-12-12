import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../components/AdmissionsGuide.tsx",import.meta.url),"utf8");
test("admissions guide remains informational",()=>{assert.match(source,/Applications are not open/);assert.match(source,/Do not make payments/);assert.doesNotMatch(source,/<form|fetch\(|<input/);});
test("FAQ uses native disclosure controls",()=>{assert.match(source,/<details/);assert.match(source,/<summary>/);});

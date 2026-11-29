import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("programme identifiers are unique",()=>{const ids=[...read("../lib/programmes.ts").matchAll(/slug:"([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,8);assert.equal(new Set(ids).size,ids.length);});
test("catalogue and detail pages disclose proposal status",()=>{assert.match(read("../app/programmes/page.tsx"),/Applications are not open/);assert.match(read("../app/programmes/[slug]/page.tsx"),/not an accredited/);});

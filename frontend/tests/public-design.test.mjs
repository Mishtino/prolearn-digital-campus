import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("homepage uses student photography and no inline architectural SVG",()=>{const p=read("../app/page.tsx");assert.match(p,/<StudentPhoto priority/);assert.doesNotMatch(p,/<svg/);});
test("public design preserves palette and reduced motion",()=>{const css=read("../app/globals.css");for(const c of ["#081D40","#0066FF","#00D9FF","#F0F6FF"])assert.ok(css.includes(c));assert.match(css,/prefers-reduced-motion/);assert.match(css,/focus-visible/);});
test("student images carry attribution and loading hints",()=>{const p=read("../components/StudentPhoto.tsx");assert.match(p,/alt=\{p.alt\}/);assert.match(p,/Illustrative photography/);assert.match(p,/loading=/);});

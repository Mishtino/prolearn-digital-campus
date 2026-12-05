import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("institutional navigation has corresponding pages",()=>{const shell=read("../components/SiteShell.tsx");const pages=read("../app/institution/[slug]/page.tsx");for(const slug of ["about","academics","admissions","campus","leadership","news"]){assert.ok(shell.includes('"'+slug+'"'));assert.ok(pages.includes(slug+":{"));}});
test("admissions remains closed",()=>assert.match(read("../app/institution/[slug]/page.tsx"),/Admissions are not open/));
test("shared layout contains header and footer",()=>{const layout=read("../app/layout.tsx");assert.match(layout,/<SiteHeader\s*\/>/);assert.match(layout,/<SiteFooter\s*\/>/);});

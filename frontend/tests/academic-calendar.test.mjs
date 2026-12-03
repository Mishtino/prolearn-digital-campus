import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("student calendar is discoverable",()=>assert.match(read("../app/student/page.tsx"),/href="\/student\/calendar"/));
test("calendar clearly discloses unofficial dates",()=>assert.match(read("../app/student/calendar/page.tsx"),/No official term dates/));
test("calendar filters local events with accessible controls",()=>{const c=read("../components/AcademicCalendar.tsx");assert.match(c,/aria-pressed/);assert.match(c,/events\.filter/);assert.doesNotMatch(c,/fetch\(/);});

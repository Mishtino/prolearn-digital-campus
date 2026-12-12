import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("grading policy activation atomically retires the previous programme policy",()=>{
 const s=read("../../database/migrations/0050_grading_policy_rollover.sql");
 assert.ok(s.includes("PERFORM pg_advisory_xact_lock(pol.programme_id)"));
 assert.ok(s.includes("WHERE programme_id=pol.programme_id AND status='active'"));
 assert.ok(s.includes("SET status='retired'"));
 assert.ok(s.includes("SET status='active',approved_by=actor,approved_at=clock_timestamp()"));
});
test("grading policy rollover rejects an earlier effective date",()=>{
 const s=read("../../database/migrations/0050_grading_policy_rollover.sql");
 assert.ok(s.includes("pol.effective_from<current_policy.effective_from"));
 assert.ok(s.includes("New policy effective date cannot precede the active policy"));
});
test("grading policy rollover retains administrator and registrar authorization",()=>{
 const s=read("../../database/migrations/0050_grading_policy_rollover.sql");
 assert.ok(s.includes("r.role IN ('administrator','registrar')"));
 assert.ok(s.includes("REVOKE ALL ON FUNCTION academic.activate_grading_policy"));
 assert.ok(s.includes("GRANT EXECUTE ON FUNCTION academic.activate_grading_policy"));
});

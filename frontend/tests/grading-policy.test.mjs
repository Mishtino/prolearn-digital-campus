import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("grading policies are institution-configured and versioned",()=>{
 const s=read("../../database/migrations/0049_grading_policy_framework.sql");
 for(const t of ["academic.grading_policies","academic.grading_bands","UNIQUE(programme_id,version)","effective_from","grade_points","is_pass"])assert.ok(s.includes(t),t);
 assert.ok(s.includes("CREATE UNIQUE INDEX one_active_grading_policy_per_programme"));
});
test("grading policy changes are restricted to academic administrators and registrars",()=>{
 const s=read("../../database/migrations/0049_grading_policy_framework.sql");
 for(const t of ["'administrator','registrar'","prolearn_academic_policy_admin","REVOKE ALL ON FUNCTION","GRANT EXECUTE ON FUNCTION"])assert.ok(s.includes(t),t);
 assert.ok(s.includes("Policy unavailable or locked"));
});
test("grading policies cannot activate with gaps or overlaps",()=>{
 const s=read("../../database/migrations/0049_grading_policy_framework.sql");
 assert.ok(s.includes("Grading bands cannot overlap"));
 assert.ok(s.includes("Grading bands must cover 0 to 100 without gaps or overlaps"));
 assert.ok(s.includes("previous_max<>min_percent"));
});

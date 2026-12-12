import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("grading policy register is restricted to active administrators and registrars",()=>{
 const s=read("../../database/migrations/0051_grading_policy_register.sql");
 assert.ok(s.includes("academic.admin_grading_policies"));
 assert.ok(s.includes("r.role IN ('administrator','registrar')"));
 assert.ok(s.includes("REVOKE ALL ON FUNCTION academic.admin_grading_policies"));
 assert.ok(s.includes("GRANT EXECUTE ON FUNCTION academic.admin_grading_policies"));
});
test("grading policy register exposes versions and configured grade bands",()=>{
 const s=read("../../database/migrations/0051_grading_policy_register.sql");
 for(const field of ["programme_title","version","effective_from","status","grade_label","grade_points","is_pass"])assert.ok(s.includes(field),field);
});
test("admin grading policy UI uses a private endpoint and handles unavailable state",()=>{
 const route=read("../../app/api/admin/grading-policies/route.ts");
 const ui=read("../../components/GradingPolicies.tsx");
 assert.ok(route.includes('Cache-Control":"private, no-store"'));
 assert.ok(route.includes("verifyAdminSession"));
 assert.ok(ui.includes('cache:"no-store"'));
 assert.ok(ui.includes("unavailable"));
});

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
for(const role of ["student","lecturer"]){
 test(role+" notice API retains role checks and private responses",()=>{
 const s=read("app/api/"+role+"/notices/route.ts");
 assert.ok(s.includes("__Host-prolearn-"+role));
 assert.match(s,/verifyAccessToken\(token\)/);
 assert.match(s,role==="student"?/authorizeStudent\(a\)/:/authorizeLecturer\(a\)/);
 assert.match(s,/private, no-store/);
 assert.match(s,/resolve_published_notices/);
 assert.match(s,/resolve_notice_read_states/);
 assert.match(s,/mark_notice_read/);
 assert.match(s,/PROLEARN_PORTAL_ORIGIN/);
 assert.doesNotMatch(s,/admin_publish_notice/);
 });
}
test("administrator publication retains independent activation and MFA",()=>{
 const s=read("app/api/admin/notices/route.ts");
 assert.match(s,/verifyAdminSession\(token\)/);
 assert.match(s,/PROLEARN_NOTICE_PUBLICATION_ENABLED/);
 assert.match(s,/admin_create_notice/);
 assert.match(s,/admin_publish_notice/);
});
test("public notice practice mode cannot mutate records",()=>{
 const s=read("components/AdminAcademicNotices.tsx");
 assert.match(s,/if\(demo\|\|!ready\|\|lock.current\)return/);
 assert.match(read("components/AdminWorkspace.tsx"),/<AdminAcademicNotices demo=\{demo\}/);
});
test("feed exposes confirmed read updates and account notification anchor",()=>{
 const s=read("components/PublishedNotices.tsx");
 assert.match(s,/if\(!response.ok\)throw Error\(\);setReads/);
 assert.match(s,/id="academic-announcements"/);
 assert.match(s,/prolearn:notice-count/);
});

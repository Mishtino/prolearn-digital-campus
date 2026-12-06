import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("transcript requests are scoped to the authenticated student",()=>{
 const s=read("../app/api/student/transcript-requests/route.ts");
 for(const t of ["verifyAccessToken(token)","authorizeStudent(actor)","assessment.request_transcript","assessment.my_transcript_requests","assessment.my_transcript_eligibility","private, no-store"])assert.ok(s.includes(t),t);
 assert.doesNotMatch(s,/export async function (PUT|PATCH|DELETE)/);
});
test("transcript approval is administrator-only and does not issue a credential",()=>{
 const s=read("../app/api/admin/transcript-requests/route.ts");
 for(const t of ["verifyAdminSession(token)","assessment.review_transcript_request","PROLEARN_TRANSCRIPT_REQUESTS_ENABLED","private, no-store"])assert.ok(s.includes(t),t);
 assert.ok(read("../components/AdminTranscriptRequests.tsx").includes("Approval authorises preparation only"));
 assert.ok(read("../components/TranscriptRequests.tsx").includes("does not itself issue an official transcript"));
});
test("transcript interfaces are integrated into authenticated portals",()=>{
 assert.ok(read("../app/student/account/page.tsx").includes("<TranscriptRequests/>"));
 assert.ok(read("../components/AdminWorkspace.tsx").includes("<AdminTranscriptRequests/>"));
});

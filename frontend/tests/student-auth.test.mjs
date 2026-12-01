import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("login remains disabled unless explicitly activated",()=>{
 const login=read("app/api/student/login/route.ts");
 assert.match(login,/PROLEARN_STUDENT_LOGIN_ENABLED !== "true"/);
 assert.match(login,/request.headers.get\("origin"\) !== origin/);
 assert.ok(login.indexOf("await authorizeStudent(identity)") < login.indexOf("response.cookies.set"));
 assert.match(login,/httpOnly: true, secure: true, sameSite: "strict"/);
 assert.match(login,/Math.min\(900,/);
});
test("protected account verifies identity and role before rendering",()=>{
 const page=read("app/student/account/page.tsx");
 assert.match(page,/await verifyAccessToken\(token\)/);
 assert.match(page,/!identity \|\| !await authorizeStudent\(identity\)/);
 assert.match(page,/force-dynamic/);
});
test("login UI is gated and logout expires the same cookie",()=>{
 assert.match(read("app/student/sign-in/page.tsx"),/enabled \? <StudentLogin\/>/);
 const logout=read("app/api/student/logout/route.ts");
 assert.match(logout,/__Host-prolearn-student/);
 assert.match(logout,/maxAge: 0/);
 assert.match(logout,/request.headers.get\("origin"\) !== origin/);
});

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAccessToken } from "../../../lib/verify-identity";
import { authorizeStudent } from "../../../lib/student-access";
import StudentLogout from "../../../components/StudentLogout";
export const dynamic = "force-dynamic";
export const metadata = {title:"Student account | Prolearn",robots:{index:false,follow:false}};
export default async function StudentAccount(){
  if(process.env.PROLEARN_STUDENT_LOGIN_ENABLED!=="true")redirect("/student/sign-in");
  const token=(await cookies()).get("__Host-prolearn-student")?.value;
  const identity=token?await verifyAccessToken(token):null;
  if(!identity || !await authorizeStudent(identity))redirect("/student/sign-in");
  return <main><section><h1>Student account</h1><p>Your student identity has been verified.</p><p>Personal academic records are not yet connected to this account.</p><StudentLogout/></section></main>;
}

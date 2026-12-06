import AcademicReport from "../../../components/AcademicReport";
import TranscriptRequests from "../../../components/TranscriptRequests";
import PersonalModules from "../../../components/PersonalModules";
import PublishedNotices from "../../../components/PublishedNotices";
import PersonalTimetable from "../../../components/PersonalTimetable";
import { loadStudentProfile, type StudentProfile } from "../../../lib/student-profile";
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
  let profile: StudentProfile|null = null;
  let unavailable = false;
  try { profile = await loadStudentProfile(identity); } catch { unavailable = true; }
  return <main><section><h1>Student account</h1><p>Your student identity has been verified.</p>{unavailable ? <p role="status">Student records are temporarily unavailable.</p> : profile ? <><p>Student number: {profile.studentNumber}</p><h2>Enrolments</h2>{profile.enrolments.length ? <ul>{profile.enrolments.map((e,i)=><li key={i}>Programme {e.programmeId}: {e.status}</li>)}</ul> : <p>No enrolments recorded.</p>}</> : <p>No student record has been linked to your account. Contact student services.</p>}<StudentLogout/></section><PersonalModules role="student"/><AcademicReport/><TranscriptRequests/><PublishedNotices role="student"/><PersonalTimetable role="student"/></main>;
}

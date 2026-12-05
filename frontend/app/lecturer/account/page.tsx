import PersonalModules from "../../../components/PersonalModules";
import PublishedNotices from "../../../components/PublishedNotices";
import PersonalTimetable from "../../../components/PersonalTimetable";
import LecturerLogout from "../../../components/LecturerLogout";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {verifyAccessToken} from "../../../lib/verify-identity";
import {authorizeLecturer,assignedClasses} from "../../../lib/lecturer-access";
export const dynamic="force-dynamic";
export const metadata={title:"My teaching classes | Prolearn",robots:{index:false,follow:false}};
export default async function Page(){
 if(process.env.PROLEARN_LECTURER_ENABLED!=="true")redirect("/lecturer/sign-in");
 const token=(await cookies()).get("__Host-prolearn-lecturer")?.value;
 const identity=token?await verifyAccessToken(token):null;
 if(!identity||!await authorizeLecturer(identity))redirect("/lecturer/sign-in");
 let classes;
 try{classes=await assignedClasses(identity);}catch{return <main><h1>My teaching classes</h1><LecturerLogout/><p role="alert">Class records are temporarily unavailable.</p></main>;}
 return <main><section><h1>My teaching classes</h1><LecturerLogout/>{classes.length===0?<p>No classes assigned.</p>:<ul>{classes.map(c=><li key={String(c.class_id)}><strong>{String(c.code)}</strong> — {String(c.title)}</li>)}</ul>}</section><PersonalModules role="lecturer"/><PublishedNotices role="lecturer"/><PersonalTimetable role="lecturer"/></main>;
}

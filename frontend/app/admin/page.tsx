import StudentRegistration from "../../components/StudentRegistration";
import AdminLogout from "../../components/AdminLogout";
import {cookies} from "next/headers";
import {verifyAccessToken} from "../../lib/verify-identity";
import {authorizeAdministrator} from "../../lib/admin-access";
import {notFound} from "next/navigation";
export const dynamic="force-dynamic";
export const metadata={title:"Institutional administration | Prolearn",robots:{index:false,follow:false}};
export default async function AdminWorkspace(){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")notFound();
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 if(!token || !await authorizeAdministrator(await verifyAccessToken(token)))notFound();
 return <main><section><p>PROLEARN / INSTITUTIONAL ADMINISTRATION</p><h1>Administration workspace</h1><p>Administrator identity verified.</p><h2>Student registry</h2><StudentRegistration/><h2>Academic operations</h2><p>Enrolment management is pending integration.</p><h2>Access governance</h2><p>Role changes and audit history are not yet available.</p><AdminLogout/></section></main>;
}

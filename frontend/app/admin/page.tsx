import AdminWorkspace from "../../components/AdminWorkspace";
import {cookies} from "next/headers";
import {verifyAdminSession} from "../../lib/verify-admin-session";
import {notFound} from "next/navigation";
export const dynamic="force-dynamic";
export const metadata={title:"Institutional administration | Prolearn",robots:{index:false,follow:false}};
export default async function Page(){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")notFound();
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 if(!token||!await verifyAdminSession(token))notFound();
 return <AdminWorkspace/>;
}

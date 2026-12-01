import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {verifyAccessToken} from "../../../lib/verify-identity";
import {authorizeAdministrator} from "../../../lib/admin-access";
import AdminMfa from "../../../components/AdminMfa";
export const dynamic="force-dynamic";
export const metadata={title:"Administrator verification | Prolearn",robots:{index:false,follow:false}};
export default async function MfaPage(){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")redirect("/admin/sign-in");
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 if(!token||!await authorizeAdministrator(await verifyAccessToken(token)))redirect("/admin/sign-in");
 return <main><section><h1>Two-step verification</h1><p>Enter the code from your enrolled authenticator.</p><AdminMfa/></section></main>;
}

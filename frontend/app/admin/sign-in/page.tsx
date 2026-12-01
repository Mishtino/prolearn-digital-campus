import AdminLogin from "../../../components/AdminLogin";
import {notFound} from "next/navigation";
export const dynamic="force-dynamic";
export const metadata={title:"Administrator sign-in | Prolearn",robots:{index:false,follow:false}};
export default function AdminSignIn(){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")notFound();
 return <main><section><h1>Institutional administrator sign-in</h1><p>Authorized staff only.</p><AdminLogin/></section></main>;
}

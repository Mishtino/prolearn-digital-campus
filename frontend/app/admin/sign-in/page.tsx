import AdminLogin from "../../../components/AdminLogin";
import PortalAccess from "../../../components/PortalAccess";
export const dynamic="force-dynamic";
export const metadata={title:"Admin sign-in | Prolearn",robots:{index:false,follow:false}};
export default function Page(){const enabled=process.env.PROLEARN_ADMIN_ENABLED==="true";return <PortalAccess role="admin" enabled={enabled}>{enabled?<AdminLogin/>:null}</PortalAccess>}

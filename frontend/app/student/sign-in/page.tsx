import StudentLogin from "../../../components/StudentLogin";
import PortalAccess from "../../../components/PortalAccess";
export const dynamic="force-dynamic";
export const metadata={title:"Student sign-in | Prolearn",robots:{index:false,follow:false}};
export default function Page(){const enabled=process.env.PROLEARN_STUDENT_LOGIN_ENABLED==="true";return <PortalAccess role="student" enabled={enabled}>{enabled ? <StudentLogin/> : null}</PortalAccess>}

import LecturerLogin from "../../../components/LecturerLogin";
import PortalAccess from "../../../components/PortalAccess";
export const dynamic="force-dynamic";
export const metadata={title:"Lecturer sign-in | Prolearn",robots:{index:false,follow:false}};
export default function Page(){const enabled=process.env.PROLEARN_LECTURER_ENABLED==="true";return <PortalAccess role="lecturer" enabled={enabled}>{enabled?<LecturerLogin/>:null}</PortalAccess>}

import LecturerLogin from "../../../components/LecturerLogin";
export const dynamic="force-dynamic";
export const metadata={title:"Lecturer sign-in | Prolearn",robots:{index:false,follow:false}};
export default function Page(){return <main><section><h1>Lecturer sign-in</h1>{process.env.PROLEARN_LECTURER_ENABLED==="true"?<LecturerLogin/>:<p>Lecturer accounts are not yet activated.</p>}<a href="/lecturer">Preview teaching workspace</a></section></main>;}

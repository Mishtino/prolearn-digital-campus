import StudentLogin from "../../../components/StudentLogin";
import Link from "next/link";
import type { Metadata } from "next";
import styles from "../portal.module.css";
export const metadata: Metadata = { title: "Student Access | Prolearn", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default function StudentAccess(){
 const enabled = process.env.PROLEARN_STUDENT_LOGIN_ENABLED === "true";
 return <main id="main" className={styles.portal}>
 <aside className={styles.sidebar}><p>PROLEARN / DIGITAL CAMPUS</p><h2>Student access</h2><p>Your academic journey starts here.</p></aside>
 <div className={styles.content}><section><p>STUDENT SERVICES</p><h1>Access your campus</h1>{enabled ? <StudentLogin/> : <p role="note" className={styles.notice}>Student authentication is not yet available. Do not submit your credentials or personal information.</p>}<div className={styles.grid}><article><h2>Explore the demonstration</h2><p>Preview the academic workspace with synthetic courses and timetable records.</p><Link className="cta" href="/student">Open demo workspace</Link></article><article><h2>Institutional accounts</h2><p>Verified student accounts will be available after identity integration and institutional approval. No account registration is currently open.</p><Link href="/programmes">Explore proposed programmes</Link></article></div></section></div>
 </main>;
}

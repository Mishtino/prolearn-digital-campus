import AdminGradeCorrections from "./AdminGradeCorrections";
import GradingPolicies from "./GradingPolicies";
import AdminTranscriptRequests from "./AdminTranscriptRequests";
import AdminAcademicNotices from "./AdminAcademicNotices";
import AdminTimetable from "./AdminTimetable";
import AdminAdmissions from "./AdminAdmissions";
import AdminEnrolment from "./AdminEnrolment";
import AdminClassCreation from "./AdminClassCreation";
import AdminTeaching from "./AdminTeaching";
import AdminStudentDirectory from "./AdminStudentDirectory";
import StudentRegistration from "./StudentRegistration";
import AdminLogout from "./AdminLogout";
import styles from "./AdminWorkspace.module.css";
const modules=[["admissions","Admissions","Application review and decisions"],["registry","Student registry","Student records, invitations and enrolments"],["academics","Academic operations","Programmes, classes and lecturer allocation"],["finance","Finance","Fee schedules, invoices and receipts"],["governance","Access governance","Roles, permissions and audit history"]];
export default function AdminWorkspace({demo=false}:{demo?:boolean}){
 return <main className={styles.workspace}><aside className={styles.sidebar}><p className={styles.brand}>PROLEARN</p><p>Institutional administration</p><nav aria-label="Administration navigation">{modules.map(([id,title])=><a key={id} href={"#"+id}>{title}</a>)}</nav>{demo?<a href="/admin/sign-in">Administrator sign-in</a>:<AdminLogout/>}</aside><div className={styles.content}><header className={styles.heading}><p>Digital campus / Administration</p><h1>Institutional overview</h1><p>{demo?"Interface preview — no live institutional records or account actions.":"Authenticated administration workspace"}</p></header><div className={styles.cards}>{modules.map(([id,title,description])=><a className={styles.card} key={id} href={"#"+id}><strong>{title}</strong><span>{description}</span></a>)}</div><section id="admissions" className={styles.panel}><h2>Admissions management</h2>{demo?<p>Application review requires administrator access.</p>:<AdminAdmissions/>}</section><section id="registry" className={styles.panel}><h2>Student registry</h2>{demo?<p>Student registration and enrolment tools require administrator access.</p>:<StudentRegistration/>}{!demo&&<AdminStudentDirectory/>}{!demo&&<AdminEnrolment/>}</section><section id="academics" className={styles.panel}><h2>Academic operations</h2>{!demo&&<><AdminClassCreation/><AdminTeaching/></>}{demo?<p>Timetable administration requires administrator access.</p>:<AdminTimetable/>}<AdminAcademicNotices demo={demo}/>{!demo&&<AdminGradeCorrections/>}{!demo&&<AdminTranscriptRequests/>}{!demo&&<div><h3>Grading policy register</h3><GradingPolicies/></div>}</section><section id="finance" className={styles.panel}><h2>Finance</h2><p>Financial records and payment operations are not enabled.</p></section><section id="governance" className={styles.panel}><h2>Access governance</h2><p>Role administration and audit history are pending integration.</p></section></div></main>;
}

import DemoAttendance from "../../components/DemoAttendance";
import styles from "./lecturer.module.css";
export const metadata={title:"Lecturer workspace | Prolearn",robots:{index:false,follow:false}};
const modules=[{code:"ICT101",name:"Computing Fundamentals",schedule:"Monday · 09:00",room:"Computer laboratory"},{code:"ICT102",name:"Programming Foundations",schedule:"Wednesday · 11:00",room:"Computer laboratory"}];
export default function LecturerWorkspace(){
 return <main className={styles.workspace}>
 <aside className={styles.sidebar}><strong>PROLEARN / FACULTY</strong><nav aria-label="Lecturer navigation">{["Overview","Modules","Schedule","Attendance","Assessments","Resources"].map(name=><a key={name} href={"#"+name.toLowerCase()}>{name}</a>)}</nav></aside>
 <div className={styles.content}><section id="overview"><p>TEACHING WORKSPACE</p><h1>Lecturer dashboard</h1><p role="note">Demonstration workspace. All modules and schedules are illustrative; no live student records are accessible.</p><div className={styles.cards}><article><strong>2</strong><p>Sample modules</p></article><article><strong>2</strong><p>Sample weekly classes</p></article><article><strong>—</strong><p>Attendance records</p></article></div></section>
 <section id="modules"><h2>Teaching modules</h2><div className={styles.cards}>{modules.map(m=><article key={m.code}><small>{m.code}</small><h3>{m.name}</h3><p>{m.room}</p></article>)}</div></section>
 <section id="schedule"><h2>Weekly teaching schedule</h2>{modules.map(m=><article key={m.code}><strong>{m.schedule} CAT</strong><p>{m.name} · {m.room}</p></article>)}</section>
 <section id="attendance"><h2>Attendance</h2><DemoAttendance/></section>
 <section id="assessments"><h2>Assessments and grading</h2><p>No assessments assigned. Grade entry is unavailable in this preview.</p></section>
 <section id="resources"><h2>Learning resources</h2><p>Resource publishing will require an authorized lecturer account and assigned module.</p></section>
 </div></main>;
}

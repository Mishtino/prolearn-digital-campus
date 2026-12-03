import Link from "next/link";
import type { Metadata } from "next";
import styles from "./portal.module.css";

export const metadata: Metadata = { title: "Student Portal | Prolearn", robots: { index: false, follow: false } };
const modules = [{code:"ICT101",title:"Computing Fundamentals",progress:75},{code:"MAT101",title:"Applied Mathematics",progress:40},{code:"COM101",title:"Academic Communication",progress:60}];
const sections = [["overview","Overview"],["courses","My courses"],["timetable","Timetable"],["results","Results"],["finance","Finance"],["library","Digital library"],["calendar","Academic calendar"]] as const;

export default function StudentPortal() {
 return <main id="main" className={styles.portal}>
 <aside className={styles.sidebar}><p>PROLEARN / DIGITAL CAMPUS</p><h2>Student workspace</h2><nav aria-label="Student navigation">{sections.map(([id,label])=><a key={id} href={"#"+id}>{label}</a>)}</nav></aside>
 <div className={styles.content}>
 <p role="note" className={styles.notice}>Demonstration only · Synthetic records · No live student account or payment access.</p>
 <section id="overview"><p>ACADEMIC WORKSPACE</p><h1>Welcome, Demo Student</h1><p>Explore your academic journey in one place.</p><div className={styles.grid}><article><strong>{modules.length}</strong><p>Sample modules</p></article><article><strong>{Math.round(modules.reduce((sum,m)=>sum+m.progress,0)/modules.length)}%</strong><p>Sample learning progress</p></article><article><strong>2</strong><p>Sample upcoming classes</p></article></div></section>
 <section id="courses"><h2>My courses</h2><div className={styles.grid}>{modules.map(m=><article key={m.code}><small>{m.code}</small><h3><Link href={"/student/courses/"+m.code}>{m.title}</Link></h3><label>{m.progress}% complete <progress max={100} value={m.progress}/></label></article>)}</div></section>
 <section id="timetable"><h2>Weekly timetable</h2><p><Link href="/student/timetable">Open full weekly timetable and deadlines</Link></p><div className={styles.grid}><article><small>Monday · 09:00</small><h3>Computing Fundamentals</h3><p>Sample lecture · Room A1</p></article><article><small>Wednesday · 11:00</small><h3>Applied Mathematics</h3><p>Sample tutorial · Room B2</p></article></div></section>
 <section id="results"><h2>Academic results</h2><p><Link href="/student/results">View academic records and transcript information</Link></p><p>No published results in this demonstration. Live results require authenticated access and institutional approval.</p></section>
 <section id="finance"><h2>Student finance</h2><p><Link href="/student/finance">View fee statements and payment history</Link></p><p>No live balance or payment facility is available in this demonstration.</p></section>
 <section id="library"><h2>Digital library</h2><p>Discover open textbooks, research and technical learning resources.</p><Link href="/student/library">Explore digital library</Link></section>
 <section id="calendar"><h2>Academic calendar and notices</h2><p>Explore sample deadlines and academic events.</p><Link href="/student/calendar">Open academic calendar</Link></section>
 </div></main>;
}

import Link from "next/link";
import DemoAssignment from "../../../../components/DemoAssignment";
import DemoLessonTracker from "../../../../components/DemoLessonTracker";
import {notFound} from "next/navigation";
import styles from "../../portal.module.css";
export const metadata={title:"Course workspace | Prolearn",robots:{index:false,follow:false}};
const courses=[
 {code:"ICT101",title:"Computing Fundamentals",units:["Computer systems","Operating systems","Digital security"],assessment:"Computer systems review"},
 {code:"MAT101",title:"Applied Mathematics",units:["Number systems","Algebra","Applied statistics"],assessment:"Algebra practice"},
 {code:"COM101",title:"Academic Communication",units:["Academic reading","Referencing","Report writing"],assessment:"Sample report outline"}
];
export function generateStaticParams(){return courses.map(({code})=>({code}));}
export default async function CoursePage({params}:{params:Promise<{code:string}>}){
 const {code}=await params;const course=courses.find(c=>c.code===code);if(!course)notFound();
 return <main id="main" className={styles.portal}><aside className={styles.sidebar}><p>PROLEARN / DIGITAL CAMPUS</p><h2>My courses</h2><nav aria-label="Course navigation"><Link href="/student#courses">Back to dashboard</Link>{courses.map(c=><Link key={c.code} href={"/student/courses/"+c.code} aria-current={c.code===code?"page":undefined}>{c.title}</Link>)}</nav></aside><div className={styles.content}><p role="note" className={styles.notice}>Demonstration only. Sample curriculum; no submissions or official grades.</p><section><p>{course.code}</p><h1>{course.title}</h1><h2>Learning units</h2><div className={styles.grid}>{course.units.map((unit,i)=><article key={unit}><small>UNIT {i+1}</small><h3>{unit}</h3><p>Proposed learning topic.</p></article>)}</div><DemoLessonTracker key={course.code} units={course.units}/></section><section><h2>Assessment overview</h2><article><DemoAssignment key={course.code} title={course.assessment}/></article></section></div></main>;
}

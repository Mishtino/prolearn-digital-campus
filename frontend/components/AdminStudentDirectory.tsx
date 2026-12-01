"use client";
import {useState} from "react";
type Student={student_number:string;enrolment_count:string};
export default function AdminStudentDirectory(){
 const [rows,setRows]=useState<Student[]>([]),[next,setNext]=useState<string|null>(null),[state,setState]=useState("idle");
 async function load(after=""){setState("loading");try{const r=await fetch("/api/admin/directory?after="+encodeURIComponent(after),{cache:"no-store"});if(!r.ok)throw new Error();const data=await r.json();setRows(data.students);setNext(data.next);setState("ready");}catch{setRows([]);setNext(null);setState("error");}}
 return <div><h3>Student directory</h3><button disabled={state==="loading"} onClick={()=>load()}>Load student records</button><div aria-live="polite">{state==="loading"?"Loading…":state==="error"?"Directory unavailable.":state==="ready"&&!rows.length?"No records on this page.":""}</div>{rows.length>0&&<table><thead><tr><th scope="col">Student number</th><th scope="col">Enrolments</th></tr></thead><tbody>{rows.map(s=><tr key={s.student_number}><td>{s.student_number}</td><td>{s.enrolment_count}</td></tr>)}</tbody></table>}{next&&<button disabled={state==="loading"} onClick={()=>load(next)}>Next page</button>}</div>;
}

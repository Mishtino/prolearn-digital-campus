"use client";
import {useState} from "react";
const roster=["DEMO-001","DEMO-002","DEMO-003","DEMO-004"];
const options=["Unmarked","Present","Absent","Late"] as const;
type Status=typeof options[number];
export default function DemoAttendance(){
 const [records,setRecords]=useState<Record<string,Status>>({});
 const [module,setModule]=useState("ICT101");
 const [review,setReview]=useState(false);
 const count=(status:Status)=>roster.filter(id=>(records[id]??"Unmarked")===status).length;
 return <div><p>Practice register only. Changes are temporary and never submitted.</p>
 <label>Module <select value={module} onChange={e=>{setModule(e.target.value);setRecords({});setReview(false);}}><option>ICT101</option><option>ICT102</option></select></label>
 <table><caption>Sample class roster</caption><thead><tr><th scope="col">Student reference</th><th scope="col">Attendance</th></tr></thead><tbody>{roster.map(id=><tr key={id}><th scope="row">{id}</th><td><select aria-label={"Attendance for "+id} disabled={review} value={records[id]??"Unmarked"} onChange={e=>setRecords(old=>({...old,[id]:e.target.value as Status}))}>{options.map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table>
 <p aria-live="polite">{options.map(s=>s+": "+count(s)).join(" · ")}</p>
 <button type="button" disabled={count("Unmarked")>0} onClick={()=>setReview(!review)}>{review?"Edit register":"Review register"}</button>{" "}<button type="button" onClick={()=>{setRecords({});setReview(false);}}>Reset</button>
 {review&&<p role="status">Practice register reviewed. No attendance records were saved.</p>}</div>;
}

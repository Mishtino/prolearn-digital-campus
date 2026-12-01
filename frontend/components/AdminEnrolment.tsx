"use client";
import {useState} from "react";
export default function AdminEnrolment(){
 const [busy,B]=useState(false),[message,M]=useState("");
 async function submit(form:HTMLFormElement){B(true);try{const r=await fetch("/api/admin/enrolments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});if(!r.ok)throw Error();const d=await r.json();M(d.id?"Pending enrolment created: "+d.id:"Class roster updated.");form.reset();}catch{M("Operation unavailable or invalid.");}finally{B(false);}}
 return <div><h3>Programme enrolment</h3><form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget);}}><input type="hidden" name="action" value="enrol"/><label>Student number<input name="studentNumber" required pattern="[A-Z0-9-]{4,32}"/></label><label>Programme ID<input name="programmeId" required pattern="[0-9]{1,18}"/></label><button disabled={busy}>Create pending enrolment</button></form><h3>Class roster allocation</h3><form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget);}}><input type="hidden" name="action" value="roster"/><label>Class ID<input name="classId" required maxLength={36}/></label><label>Active enrolment ID<input name="enrolmentId" required maxLength={36}/></label><button disabled={busy}>Add to roster</button></form><p role="status">{message}</p></div>;
}

"use client";
import {useState} from "react";
export default function AdminClassCreation(){
 const [busy,B]=useState(false),[message,M]=useState("");
 return <form onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const data=Object.fromEntries(new FormData(form));B(true);try{const r=await fetch("/api/admin/classes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});if(!r.ok)throw Error();form.reset();M("Class created. Reload the teaching directory to allocate lecturers.");}catch{M("Class creation unavailable or invalid.");}finally{B(false);}}}><h3>Create class</h3><label>Programme ID<input name="programmeId" required pattern="[0-9]{1,18}" inputMode="numeric"/></label><label>Class code<input name="code" required pattern="[A-Z0-9][A-Z0-9-]{1,31}" maxLength={32}/></label><label>Class title<input name="title" required minLength={2} maxLength={160}/></label><button disabled={busy}>Create class</button><p role="status">{message}</p></form>;
}

"use client";
import {useState} from "react";
type Application={application_id:string;programme_id:string;cycle_id:string;status:string};
export default function AdminAdmissions(){
 const [rows,R]=useState<Application[]>([]),[enabled,E]=useState(false),[busy,B]=useState(false),[message,M]=useState(""),[decision,D]=useState<{id:string;expected:string;next:string}|null>(null);
 async function load(){B(true);try{const r=await fetch("/api/admin/admissions",{cache:"no-store"});if(!r.ok)throw Error();const d=await r.json();R(d.applications);E(d.enabled);M(d.applications.length?"Review queue loaded (up to 100).":"No applications awaiting review.");}catch{R([]);E(false);M("Admissions queue unavailable.");}finally{B(false);}}
 async function save(){if(!decision)return;B(true);try{const r=await fetch("/api/admin/admissions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(decision)});if(!r.ok)throw Error();D(null);await load();}catch{M("Decision failed. Reload the queue.");}finally{B(false);}}
 return <div><button disabled={busy} onClick={load}>Load applications</button><p role="status">{message}</p>{!enabled&&<p>Admissions decisions are not enabled.</p>}{rows.map(a=><article key={a.application_id}><p>Application {a.application_id} — Programme {a.programme_id} — {a.status}</p>{(a.status==="submitted"?["under_review"]:["accepted","rejected"]).map(next=><button key={next} disabled={busy||!enabled} onClick={()=>D({id:a.application_id,expected:a.status,next})}>{next.replace("_"," ")}</button>)}</article>)}{decision&&<div><p>Confirm {decision.next} for application {decision.id}?</p><button disabled={busy||!enabled} onClick={save}>Confirm decision</button><button disabled={busy} onClick={()=>D(null)}>Cancel</button></div>}</div>;
}

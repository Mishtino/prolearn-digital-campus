"use client";
import {useEffect,useState} from "react";
import styles from "./GradingPolicies.module.css";
type Band={minPercent:string|number;maxPercent:string|number;gradeLabel:string;gradePoints:string|number;isPass:boolean};
type Policy={programme_id:string;programme_title:string;policy_id:string|null;version:number|null;policy_name:string|null;effective_from:string|null;status:string|null;approved_at:string|null;bands:Band[]};
export default function GradingPolicies(){
 const [items,setItems]=useState<Policy[]>([]);
 const [state,setState]=useState<"loading"|"ready"|"unavailable">("loading");
 useEffect(()=>{let live=true;fetch("/api/admin/grading-policies",{cache:"no-store"}).then(async r=>{if(!r.ok)throw new Error("unavailable");const d=await r.json();if(live){setItems(d.policies??[]);setState("ready");}}).catch(()=>{if(live)setState("unavailable");});return()=>{live=false;};},[]);
 return <div className={styles.wrap} aria-live="polite">
  {state==="loading"&&<p>Loading grading policy register…</p>}
  {state==="unavailable"&&<p>Grading policy register is not enabled or could not be reached.</p>}
  {state==="ready"&&items.length===0&&<p>No programmes are currently available.</p>}
  {state==="ready"&&items.map((p,i)=><article className={styles.item} key={p.policy_id??p.programme_id+"-"+i}>
   <div className={styles.heading}><div><h3>{p.programme_title}</h3><p>{p.policy_name?"Policy v"+p.version+" · effective "+p.effective_from:"No grading policy configured"}</p></div><span data-status={p.status??"none"}>{p.status??"Not configured"}</span></div>
   {p.policy_id&&<><p className={styles.note}>Institutional grading rules are displayed as configured. No default grade scale is assumed.</p><div className={styles.table}><div className={styles.row}><strong>Range</strong><strong>Grade</strong><strong>Points</strong><strong>Result</strong></div>{(p.bands??[]).map((b,j)=><div className={styles.row} key={j}><span>{b.minPercent}–{b.maxPercent}%</span><span>{b.gradeLabel}</span><span>{b.gradePoints}</span><span>{b.isPass?"Pass":"Not pass"}</span></div>)}</div></>}
  </article>)}
 </div>;
}

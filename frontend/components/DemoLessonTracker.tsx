"use client";
import {useState} from "react";
export default function DemoLessonTracker({units}:{units:string[]}){
 const [completed,setCompleted]=useState<string[]>([]);
 const count=units.filter(unit=>completed.includes(unit)).length;
 return <div><p aria-live="polite">{count} of {units.length} learning units completed</p><progress aria-label="Lesson completion" max={units.length||1} value={count}/><fieldset><legend>Practice checklist</legend>{units.map(unit=><p key={unit}><label><input type="checkbox" checked={completed.includes(unit)} onChange={e=>{const checked=e.currentTarget.checked;setCompleted(previous=>checked?[...previous.filter(x=>x!==unit),unit]:previous.filter(x=>x!==unit));}}/> {unit}</label></p>)}</fieldset><button type="button" onClick={()=>setCompleted([])}>Reset practice progress</button><p><small>Demo progress is temporary and resets when you leave or reload this page. It is not an official academic record.</small></p></div>;
}

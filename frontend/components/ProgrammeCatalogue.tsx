"use client";
import {useState} from "react";
import Link from "next/link";
import {programmes,schools,levels} from "../lib/programmes";
export default function ProgrammeCatalogue(){
const [query,setQuery]=useState(""),[school,setSchool]=useState(""),[level,setLevel]=useState("");
const q=query.trim().toLowerCase();
const matches=programmes.filter(p=>(!school||p.school===school)&&(!level||p.level===level)&&(!q||[p.title,p.summary,p.school,p.level].join(" ").toLowerCase().includes(q)));
return <div className="programme-catalogue"><div className="programme-filters"><label>Search programmes<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. accounting"/></label><label>Academic school<select value={school} onChange={e=>setSchool(e.target.value)}><option value="">All schools</option>{schools.map(s=><option key={s}>{s}</option>)}</select></label><label>Qualification type<select value={level} onChange={e=>setLevel(e.target.value)}><option value="">All types</option>{levels.map(s=><option key={s}>{s}</option>)}</select></label><button type="button" onClick={()=>{setQuery("");setSchool("");setLevel("");}}>Clear filters</button></div><p aria-live="polite">{matches.length} proposed programme{matches.length===1?"":"s"}</p><div className="cards">{matches.map(p=><article key={p.slug}><p className="eyebrow">{p.school}</p><h3>{p.title}</h3><p>{p.summary}</p><p><small>{p.level} · Proposed</small></p><Link href={"/programmes/"+p.slug}>Explore programme <span aria-hidden="true">→</span></Link></article>)}</div>{!matches.length&&<p>No matching programmes. Try clearing the filters.</p>}</div>
}

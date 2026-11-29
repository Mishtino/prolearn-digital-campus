import {notFound} from "next/navigation";
import Link from "next/link";
import {programmes} from "../../../lib/programmes";
export function generateStaticParams(){return programmes.map(p=>({slug:p.slug}));}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const p=programmes.find(p=>p.slug===slug);if(!p)notFound();return <main id="main"><section className="hero interior"><p className="eyebrow">{p.school} · PROPOSED</p><h1>{p.title}</h1><p>{p.summary}</p></section><aside className="notice">This programme is a planning concept, not an accredited or currently available qualification.</aside><section><h2>Programme overview</h2><p>Proposed qualification type: {p.level}.</p><p>Curriculum, duration, entry criteria, tuition and awarding arrangements will be confirmed only after academic and regulatory review.</p><Link className="cta" href="/programmes">Explore other programmes</Link></section></main>}

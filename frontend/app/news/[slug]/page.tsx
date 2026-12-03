import Link from "next/link";
import {notFound} from "next/navigation";
import {news} from "../../../lib/news";
export function generateStaticParams(){return news.map(n=>({slug:n.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const n=news.find(n=>n.slug===slug);return {title:n?n.title+" | Prolearn Institute":"Update not found"}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const n=news.find(n=>n.slug===slug);if(!n)notFound();return <main id="main"><section className="hero interior"><p className="eyebrow">{n.category} · DEVELOPMENT UPDATE</p><h1>{n.title}</h1><p>{n.summary}</p></section><section className="news-article"><p>{n.body}</p><Link className="cta" href={n.href}>Explore related information</Link><p><Link href="/institution/news">Return to news and updates</Link></p></section></main>}

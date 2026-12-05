"use client";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
type Theme="system"|"light"|"dark";
export default function PublicTheme(){const path=usePathname();const isPublic=!/^\/(student|lecturer|admin)(\/|$)/.test(path);const [theme,setTheme]=useState<Theme>("system");const [ready,setReady]=useState(false);
useEffect(()=>{try{const saved=localStorage.getItem("prolearn-public-theme");if(saved==="light"||saved==="dark"||saved==="system")setTheme(saved)}catch{}setReady(true)},[]);
useEffect(()=>{if(!ready)return;const media=window.matchMedia("(prefers-color-scheme: dark)");function apply(){if(isPublic)document.documentElement.dataset.publicTheme=theme==="system"?(media.matches?"dark":"light"):theme;else delete document.documentElement.dataset.publicTheme}apply();media.addEventListener("change",apply);return()=>{media.removeEventListener("change",apply);delete document.documentElement.dataset.publicTheme}},[theme,ready,isPublic]);
if(!isPublic)return null;return <label className="public-theme">Appearance<select aria-label="Website appearance" value={theme} onChange={e=>{const next=e.target.value as Theme;setTheme(next);try{localStorage.setItem("prolearn-public-theme",next)}catch{}}}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>}

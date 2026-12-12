import {SiteHeader,SiteFooter} from "../components/SiteShell";
import CampusShell from "../components/CampusShell";
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"Prolearn Institute | Digital Campus",icons:{icon:"/favicon.svg"},description:"Explore the proposed academic vision of Prolearn Institute in Goromonzi, Zimbabwe.",robots:{index:false,follow:false},openGraph:{type:"website",siteName:"Prolearn Institute",locale:"en_ZW",title:"Prolearn Institute",description:"Education for a changing world. Proposed tertiary institution in Goromonzi, Zimbabwe."},twitter:{card:"summary",title:"Prolearn Institute",description:"Explore our proposed academic vision."}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><CampusShell header={<SiteHeader/>} footer={<SiteFooter/>}>{children}</CampusShell></body></html>}

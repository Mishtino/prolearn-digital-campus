import {SiteHeader,SiteFooter} from "../components/SiteShell";
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"Prolearn Institute | Digital Campus",icons:{icon:"/favicon.svg"},description:"Proposed higher education institution in Goromonzi, Zimbabwe."};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><SiteHeader/>{children}<SiteFooter/></body></html>}

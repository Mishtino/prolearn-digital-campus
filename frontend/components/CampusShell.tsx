"use client";
import {usePathname} from "next/navigation";
import Link from "next/link";
import type {ReactNode} from "react";
export default function CampusShell({children,header,footer}:{children:ReactNode;header:ReactNode;footer:ReactNode}){const path=usePathname();const role=path.match(/^\/(student|lecturer|admin)(\/|$)/)?.[1];if(!role)return <>{header}{children}{footer}</>;const label=role==="admin"?"Administration":role==="student"?"Student":"Lecturer";return <div className="campus-shell"><a className="skip" href="#main">Skip to content</a><header className="campus-shell-header"><Link href="/" className="campus-shell-brand"><img src="/brand/mark-color.svg" width={92} height={40} alt="Prolearn Institute"/><span>Digital Campus</span></Link><span className="campus-shell-role">{label} portal</span><Link href="/">Institution website</Link></header>{children}<footer className="campus-shell-footer">Prolearn Digital Campus · {label} workspace · Institution in development</footer></div>}

"use client";
import {useState,type FormEvent} from "react";
export default function AdminMfa(){
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function submit(event:FormEvent<HTMLFormElement>){
 event.preventDefault();
 if(busy)return;
 const form=event.currentTarget;
 const code=String(new FormData(form).get("code")??"");
 if(!/^\d{6}$/.test(code)){setError("Enter six digits.");return;}
 setBusy(true);setError("");
 try{
 const response=await fetch("/api/admin/mfa",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code}),cache:"no-store"});
 form.reset();
 if(response.ok){window.location.assign("/admin");return;}
 setError(response.status===409?"No verified authenticator is enrolled. Contact the system administrator.":response.status===429?"Too many attempts. Try again later.":"Verification unsuccessful. Sign in again if your session expired.");
 }catch{setError("Verification unavailable. Try again.");}finally{setBusy(false);}
 }
 return <form onSubmit={submit}><p><label htmlFor="mfa-code">Authentication code</label><br/><input id="mfa-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required disabled={busy}/></p><button disabled={busy}>{busy?"Verifying…":"Verify identity"}</button><p role="alert">{error}</p><a href="/admin/sign-in">Return to sign-in</a></form>;
}

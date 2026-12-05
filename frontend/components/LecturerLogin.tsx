"use client";
import { useState, type FormEvent } from "react";
export default function LecturerLogin() {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy)return;
    const form=event.currentTarget;
    const data=new FormData(form);
    setBusy(true);setMessage("");
    try {
      const response=await fetch("/api/lecturer/login",{
        method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({email:data.get("email"),password:data.get("password")})
      });
      form.reset();
      if(response.ok){window.location.assign("/lecturer/account");return;}
      setMessage(response.status===503?"Lecturer access is not available yet.":"Unable to sign in. Contact your system administrator if the problem continues.");
    }catch{form.reset();setMessage("Connection unavailable. Please try again.");}
    finally{setBusy(false);}
  }
  return <form onSubmit={submit}>
    <p><label htmlFor="lecturer-email">Institutional email</label><br/><input id="lecturer-email" name="email" type="email" autoComplete="username" required maxLength={254}/></p>
    <p><label htmlFor="lecturer-password">Password</label><br/><input id="lecturer-password" name="password" type="password" autoComplete="current-password" required maxLength={1024}/></p>
    <button type="submit" disabled={busy}>{busy?"Signing in…":"Sign in"}</button>
    <p role="status" aria-live="polite">{message}</p>
  </form>;
}

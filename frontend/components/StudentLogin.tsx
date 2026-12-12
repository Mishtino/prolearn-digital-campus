"use client";
import { useState, type FormEvent } from "react";
export default function StudentLogin() {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy)return;
    const form=event.currentTarget;
    const data=new FormData(form);
    setBusy(true);setMessage("");
    try {
      const response=await fetch("/api/student/login",{
        method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({email:data.get("email"),password:data.get("password")})
      });
      form.reset();
      if(response.ok){window.location.assign("/student/account");return;}
      setMessage(response.status===503?"Student access is not available yet.":"Unable to sign in. Contact student services if the problem continues.");
    }catch{form.reset();setMessage("Connection unavailable. Please try again.");}
    finally{setBusy(false);}
  }
  return <form onSubmit={submit}>
    <p><label htmlFor="student-email">Institutional email</label><br/><input id="student-email" name="email" type="email" autoComplete="username" required maxLength={254}/></p>
    <p><label htmlFor="student-password">Password</label><br/><input id="student-password" name="password" type="password" autoComplete="current-password" required maxLength={1024}/></p>
    <button type="submit" disabled={busy}>{busy?"Signing in…":"Sign in"}</button>
    <p role="status" aria-live="polite">{message}</p>
  </form>;
}

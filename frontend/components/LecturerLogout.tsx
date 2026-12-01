"use client";
import {useState} from "react";
export default function LecturerLogout(){
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 async function logout(){
  setBusy(true);
  try{
   const response=await fetch("/api/lecturer/logout",{method:"POST",credentials:"same-origin"});
   if(!response.ok)throw new Error("logout failed");
   window.location.replace("/lecturer/sign-in");
  }catch{setMessage("Sign-out failed. Please retry.");}
  finally{setBusy(false);}
 }
 return <><button type="button" onClick={logout} disabled={busy}>Sign out</button><p role="status">{message}</p></>;
}

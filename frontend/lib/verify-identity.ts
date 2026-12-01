import "server-only";
import type {VerifiedIdentity} from "./student-access";

// Supabase Auth user endpoint validates the access token remotely.
// Configuration must point to the institution's approved Auth project.
export async function verifyAccessToken(token:string):Promise<VerifiedIdentity|null>{
 const base=process.env.PROLEARN_AUTH_URL;
 const key=process.env.PROLEARN_AUTH_PUBLIC_KEY;
 if(!base||!key||!token||token.length>8192||!/^[-\w.]+$/.test(token))return null;
 try{
  const url=new URL(base);
  if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/")return null;
  const response=await fetch(new URL("/auth/v1/user",url),{headers:{Authorization:"Bearer "+token,apikey:key},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!response.ok)return null;
  const user=await response.json();
  if(typeof user.id!=="string"||!user.id||user.is_anonymous===true||user.aud!=="authenticated")return null;
  return {issuer:url.origin+"/auth/v1",subject:user.id};
 }catch{return null;}
}

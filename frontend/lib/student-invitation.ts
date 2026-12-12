import "server-only";
import {authorizeAdministrator} from "./admin-access";
import {provisionVerifiedStudent} from "./student-provisioning";
import type {VerifiedIdentity} from "./student-access";

export type InvitationOutcome =
 | {status:"registered";studentId:string}
 | {status:"reconciliation_required";providerSubject:string}
 | {status:"provider_outcome_unknown"};

export async function inviteStudent(admin:VerifiedIdentity,email:string,studentNumber:string):Promise<InvitationOutcome>{
 if(process.env.PROLEARN_INVITATIONS_ENABLED!=="true" || process.env.PROLEARN_PROVISIONING_ENABLED!=="true")throw new Error("Invitations disabled");
 if(!await authorizeAdministrator(admin))throw new Error("Forbidden");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!/^[A-Z0-9-]{4,32}$/.test(studentNumber))throw new Error("Invalid input");
 const base=process.env.PROLEARN_AUTH_URL;
 const secret=process.env.PROLEARN_AUTH_ADMIN_KEY;
 if(!base||!secret||!process.env.STUDENT_PROVISIONER_DATABASE_URL)throw new Error("Unavailable");
 const url=new URL(base);
 if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/"||admin.issuer!==url.origin+"/auth/v1")throw new Error("Invalid provider");
 let subject:string;
 try{
  const response=await fetch(new URL("/auth/v1/invite",url),{method:"POST",headers:{apikey:secret,Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({email}),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000)});
  if(!response.ok)return {status:"provider_outcome_unknown"};
  const user=await response.json();
  if(typeof user.id!=="string"||!user.id)return {status:"provider_outcome_unknown"};
  subject=user.id;
 }catch{return {status:"provider_outcome_unknown"};}
 try{
  const studentId=await provisionVerifiedStudent(admin,{issuer:admin.issuer,subject},studentNumber);
  return {status:"registered",studentId};
 }catch{return {status:"reconciliation_required",providerSubject:subject};}
}

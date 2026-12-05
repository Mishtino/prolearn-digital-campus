import "server-only";
import {verifyAccessToken} from "./verify-identity";
import {authorizeAdministrator} from "./admin-access";
import type {VerifiedIdentity} from "./student-access";

export async function verifyAdminSession(token:string):Promise<VerifiedIdentity|null>{
 // Validate the exact token with the configured provider before reading claims.
 const identity=await verifyAccessToken(token);
 if(!identity)return null;
 try{
  const parts=token.split(".");
  if(parts.length!==3)return null;
  const claims=JSON.parse(Buffer.from(parts[1],"base64url").toString("utf8"));
  if(claims.aal!=="aal2" || claims.sub!==identity.subject || claims.iss!==identity.issuer ||
   claims.role!=="authenticated" || claims.aud!=="authenticated" ||
   typeof claims.exp!=="number" || !Number.isFinite(claims.exp) || claims.exp<=Date.now()/1000)return null;
  return await authorizeAdministrator(identity)?identity:null;
 }catch{return null;}
}

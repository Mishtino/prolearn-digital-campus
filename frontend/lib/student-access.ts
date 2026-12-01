import "server-only";
import {neon} from "@neondatabase/serverless";

// Only a trusted server-side token verifier may supply this identity.
// Never construct it from request headers, form fields or decoded unverified JWTs.
export type VerifiedIdentity = Readonly<{issuer:string;subject:string}>;
export async function authorizeStudent(identity:VerifiedIdentity|null):Promise<boolean>{
 if(!identity || !identity.issuer || !identity.subject)return false;
 const url=process.env.IDENTITY_RESOLVER_DATABASE_URL;
 if(!url)return false;
 try{
  const sql=neon(url);
  const rows=await sql`SELECT identity.resolve_roles(${identity.issuer},${identity.subject}) AS roles`;
  return Array.isArray(rows[0]?.roles)&&rows[0].roles.includes("student");
 }catch{return false;}
}
// No authentication provider is configured yet. Do not expose protected records.
export async function currentVerifiedIdentity():Promise<VerifiedIdentity|null>{return null;}

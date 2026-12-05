import "server-only";
import {neon} from "@neondatabase/serverless";
import type {VerifiedIdentity} from "./student-access";
export async function authorizeLecturer(identity:VerifiedIdentity|null):Promise<boolean>{
 const url=process.env.IDENTITY_RESOLVER_DATABASE_URL;
 if(!identity||!url)return false;
 try{const sql=neon(url);const rows=await sql`SELECT identity.resolve_roles(${identity.issuer},${identity.subject}) AS roles`;return Array.isArray(rows[0]?.roles)&&rows[0].roles.includes("lecturer");}catch{return false;}
}
export async function assignedClasses(identity:VerifiedIdentity){
 if(!await authorizeLecturer(identity))throw new Error("Forbidden");
 const url=process.env.LECTURER_READER_DATABASE_URL;
 if(!url)throw new Error("Unavailable");
 const sql=neon(url);
 return await sql`SELECT class_id,code,title,programme_id::text FROM teaching.resolve_lecturer_classes(${identity.issuer},${identity.subject})`;
}

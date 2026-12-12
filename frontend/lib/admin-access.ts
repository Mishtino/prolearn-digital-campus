import "server-only";
import { neon } from "@neondatabase/serverless";
import type { VerifiedIdentity } from "./student-access";
export async function authorizeAdministrator(identity: VerifiedIdentity|null): Promise<boolean> {
 if(!identity?.issuer || !identity.subject || !process.env.IDENTITY_RESOLVER_DATABASE_URL)return false;
 try {
  const sql=neon(process.env.IDENTITY_RESOLVER_DATABASE_URL);
  const rows=await sql`SELECT identity.resolve_roles(${identity.issuer},${identity.subject}) AS roles`;
  return Array.isArray(rows[0]?.roles) && rows[0].roles.includes("administrator");
 } catch { return false; }
}

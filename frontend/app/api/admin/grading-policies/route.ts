import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
export const dynamic="force-dynamic";
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
export async function GET(){
 const url=process.env.GRADE_REVIEW_DATABASE_URL;
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true"||process.env.PROLEARN_GRADING_POLICIES_ENABLED!=="true"||!url)return reply(503,{error:"Unavailable"});
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const actor=token?await verifyAdminSession(token):null;
 if(!actor)return reply(403,{error:"Forbidden"});
 try{const sql=neon(url);const policies=await sql`SELECT * FROM academic.admin_grading_policies(${actor.issuer},${actor.subject})`;return reply(200,{policies});}
 catch(e){return (e as {code?:string}).code==="42501"?reply(403,{error:"Forbidden"}):reply(503,{error:"Unavailable"});}
}

import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeAdministrator} from "../../../../lib/admin-access";
export const dynamic="force-dynamic";
const reply=(status:number,error:string)=>NextResponse.json({error},{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")return reply(404,"Unavailable");
 if(!process.env.PROLEARN_PORTAL_ORIGIN || request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return reply(403,"Forbidden");
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const identity=token?await verifyAccessToken(token):null;
 if(!identity || !await authorizeAdministrator(identity))return reply(403,"Forbidden");
 // Hard interlock: invitation dispatch must not be wired until durable
 // reconciliation, idempotency and administrator MFA are implemented.
 return reply(503,"Student registration is not yet available.");
}

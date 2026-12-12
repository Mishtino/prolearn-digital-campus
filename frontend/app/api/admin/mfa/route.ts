import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeAdministrator} from "../../../../lib/admin-access";
import {verifyAdminSession} from "../../../../lib/verify-admin-session";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const fail=(status:number)=>NextResponse.json({error:"Authenticator verification unavailable or unsuccessful."},{status,headers});
export async function POST(request:Request){
 if(process.env.PROLEARN_ADMIN_ENABLED!=="true")return fail(503);
 if(!process.env.PROLEARN_PORTAL_ORIGIN||request.headers.get("origin")!==process.env.PROLEARN_PORTAL_ORIGIN)return fail(403);
 if(!request.headers.get("content-type")?.startsWith("application/json"))return fail(415);
 try{
 const token=(await cookies()).get("__Host-prolearn-admin")?.value;
 const identity=token?await verifyAccessToken(token):null;
 if(!token||!identity||!await authorizeAdministrator(identity))return fail(403);
 const raw=await request.text();
 if(raw.length>256)return fail(413);
 const {code}=JSON.parse(raw);
 if(typeof code!=="string"||!/^\d{6}$/.test(code))return fail(400);
 const key=process.env.PROLEARN_AUTH_PUBLIC_KEY;
 if(!key)return fail(503);
 const provider=new URL(identity.issuer);
 const call=(path:string,body?:object)=>fetch(new URL("/auth/v1/"+path,provider),{method:body?"POST":"GET",headers:{apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
 const userResponse=await call("user");
 if(!userResponse.ok)return fail(401);
 const user=await userResponse.json();
 const factor=Array.isArray(user.factors)?user.factors.find((f:{factor_type?:string;status?:string;id?:string})=>f.factor_type==="totp"&&f.status==="verified"&&typeof f.id==="string"&&/^[a-f0-9-]{36}$/i.test(f.id)):null;
 if(!factor)return fail(409);
 const challenge=await call("factors/"+factor.id+"/challenge",{});
 if(!challenge.ok)return fail(challenge.status===429?429:401);
 const {id}=await challenge.json();
 if(typeof id!=="string"||!id)return fail(401);
 const verified=await call("factors/"+factor.id+"/verify",{challenge_id:id,code});
 if(!verified.ok)return fail(verified.status===429?429:401);
 const session=await verified.json();
 if(typeof session.access_token!=="string"||session.access_token.length>3500||!Number.isFinite(session.expires_in)||session.expires_in<1)return fail(401);
 const upgraded=await verifyAdminSession(session.access_token);
 if(!upgraded||upgraded.subject!==identity.subject||upgraded.issuer!==identity.issuer)return fail(403);
 const response=NextResponse.json({authenticated:true},{headers});
 response.cookies.set("__Host-prolearn-admin",session.access_token,{httpOnly:true,secure:true,sameSite:"strict",path:"/",maxAge:Math.min(900,Math.floor(session.expires_in))});
 return response;
 }catch{return fail(503);}
}

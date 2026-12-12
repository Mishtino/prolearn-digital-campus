import {NextResponse} from "next/server";
import {verifyAccessToken} from "../../../../lib/verify-identity";
import {authorizeStudent} from "../../../../lib/student-access";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","Vary":"Authorization"};
export async function GET(request:Request){
 const match=/^Bearer ([^\s]+)$/i.exec(request.headers.get("authorization")??"");
 const identity=match?await verifyAccessToken(match[1]):null;
 if(!identity)return NextResponse.json({authenticated:false},{status:401,headers});
 if(!await authorizeStudent(identity))return NextResponse.json({authenticated:true,authorized:false},{status:403,headers});
 return NextResponse.json({authenticated:true,authorized:true},{headers});
}

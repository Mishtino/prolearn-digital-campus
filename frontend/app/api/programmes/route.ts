import {neon} from "@neondatabase/serverless";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(){
const url=process.env.CATALOGUE_DATABASE_URL;
if(!url)return Response.json({error:"Live catalogue unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
try{
const sql=neon(url);
const rows=await sql`SELECT slug,title,school,qualification_type AS level,summary FROM academic.public_catalogue ORDER BY school,title LIMIT 200`;
return Response.json({programmes:rows,source:"database"},{headers:{"Cache-Control":"no-store"}});
}catch{return Response.json({error:"Live catalogue unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});}
}

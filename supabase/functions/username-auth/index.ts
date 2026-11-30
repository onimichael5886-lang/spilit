// Deploy with: supabase functions deploy username-auth
// Set USERNAME_AUTH_SECRET and SUPABASE_SERVICE_ROLE_KEY as Edge Function secrets.
// Never put the service-role key in the React app.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const {action,username,password,school}=await req.json();
  const u=String(username||"").trim().toLowerCase();
  if(!/^[a-z0-9_]{3,20}$/.test(u)||typeof password!=="string"||password.length<8||password.length>128)return json({error:"Check your username and password."},400);
  const url=Deno.env.get("SUPABASE_URL")!, anon=Deno.env.get("SUPABASE_ANON_KEY")!, service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin=createClient(url,service), auth=createClient(url,anon);
  // Deterministic internal alias; it is never shown publicly. The secret prevents guessing aliases.
  const secret=Deno.env.get("USERNAME_AUTH_SECRET");
  if(!secret)return json({error:"Username authentication is not configured."},500);
  const bytes=new TextEncoder().encode(secret+":"+u);
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  const alias=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("")+"@accounts.spill.invalid";
  if(action==="signup"){
    const {data:existing}=await admin.from("spill_profiles").select("id").eq("username",u).maybeSingle();
    if(existing)return json({error:"That username is already taken."},409);
    const {data,error}=await admin.auth.admin.createUser({email:alias,password,email_confirm:true,user_metadata:{username:u}});
    if(error)return json({error:error.message},400);
    const {error:profileError}=await admin.from("spill_profiles").insert({id:data.user.id,username:u,school:String(school||"").slice(0,100)});
    if(profileError){await admin.auth.admin.deleteUser(data.user.id);return json({error:"Could not create profile."},500);}
  } else if(action!=="login") return json({error:"Invalid action."},400);
  const {data,error}=await auth.auth.signInWithPassword({email:alias,password});
  if(error)return json({error:"Incorrect username or password."},401);
  return json({user:{id:data.user.id,user_metadata:{username:u}},session:data.session});
 }catch(e){return json({error:"Request could not be completed."},500);}
});
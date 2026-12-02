
const base=Deno.env.get("SUPABASE_URL")!;
const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
class HttpError extends Error {constructor(public status:number,message:string){super(message)}}
const json=(data:unknown,status=200,headers=new Headers())=>{headers.set("Content-Type","application/json; charset=utf-8");headers.set("Cache-Control","no-store");return new Response(JSON.stringify(data),{status,headers})};
async function upstream(path:string,opts:RequestInit={},key=anon,token=key){
 const h=new Headers(opts.headers);h.set("apikey",key);h.set("Authorization","Bearer "+token);h.set("Content-Type","application/json");
 const r=await fetch(base+path,{...opts,headers:h,signal:AbortSignal.timeout(10000)});
 const text=await r.text();let data:any=null;try{data=text?JSON.parse(text):null}catch{}
 if(!r.ok)throw new HttpError(r.status>=500?502:r.status===429?429:400,"Não foi possível concluir a operação.");
 return data;
}
const db=(table:string,params:Record<string,string>={},method="GET",data?:unknown)=>upstream("/rest/v1/"+table+"?"+new URLSearchParams(params),{method,headers:{"Prefer":"return=representation"},...(data===undefined?{}:{body:JSON.stringify(data)})},secret);
const eq=(v:string)=>"eq."+v;
const safe=(v:unknown,n:number)=>typeof v==="string"?v.trim().replace(/[<>]/g,"").slice(0,n):"";
const uuid=(v:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const cookie=(req:Request,key:string)=>req.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith(key+"="))?.slice(key.length+1)||"";
const authToken=(req:Request)=>cookie(req,"bayom_access")||req.headers.get("authorization")?.replace(/^Bearer /i,"")||"";
const sessionHeaders=(session:any)=>{const h=new Headers();h.append("Set-Cookie","bayom_access="+session.access_token+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+Math.min(Number(session.expires_in)||3600,3600));return h};
async function identity(req:Request){
 const token=authToken(req);if(!token)throw new HttpError(401,"Faça login novamente.");
 try{const u=await upstream("/auth/v1/user",{},anon,token);if(!u?.id||!u.email_confirmed_at)throw Error();return u}catch{throw new HttpError(401,"Sessão inválida ou e-mail não confirmado.")}
}
async function permissions(u:any){
 if(!u?.id||!u.email_confirmed_at||typeof u.email!=="string")return {accountType:"aplicador",panelAccess:true,customAvatar:false};
 const p=(await db("bayom_reserved_accounts",{email:eq(u.email.toLowerCase()),select:"account_type,panel_access,custom_avatar"}))[0];
 if(!p)return {accountType:"aplicador",panelAccess:true,customAvatar:false};
 if(p.custom_avatar){
   const grants=await db("bayom_custom_avatar_permissions",{user_id:eq(u.id),select:"user_id"});
   if(!grants.length){try{await db("bayom_custom_avatar_permissions",{},"POST",{user_id:u.id})}catch{const check=await db("bayom_custom_avatar_permissions",{user_id:eq(u.id),select:"user_id"});if(!check.length)throw new HttpError(502,"Não foi possível validar a permissão.");}}
 }
 return {accountType:p.account_type,panelAccess:p.panel_access===true,customAvatar:p.custom_avatar===true};
}
async function profile(u:any){
 const access=await permissions(u);
 let p=(await db("bayom_profiles",{user_id:eq(u.id),select:"*"}))[0];
 if(!p){try{p=(await db("bayom_profiles",{},"POST",{user_id:u.id,name:safe(u.user_metadata?.name,80)||"Aplicador"}))[0]}catch{p=(await db("bayom_profiles",{user_id:eq(u.id),select:"*"}))[0]}}
 if(!p)throw new HttpError(502,"Perfil indisponível.");
 return {id:u.id,name:p.name,email:u.email,emailVerified:!!u.email_confirmed_at,role:access.accountType,canAccessPanel:access.panelAccess,canUploadCustomAvatar:access.customAvatar,plan:"free",organizationId:null,onboardingCompleted:p.onboarding_completed,onboardingGoal:p.onboarding_goal,createdAt:p.created_at,updatedAt:p.updated_at};
}
const limits={id:"free",name:"Free",audience:"Para começar",priceMonthlyCents:0,priceLabel:"R$ 0/mês",maxActiveActivities:3,maxTeamsPerSession:15,maxQuestionsPerActivity:20,aiMonthlyLimit:3,maxHosts:1,features:["Biblioteca de mascotes"]};
function activityData(input:any){
 if(!input||typeof input!=="object")throw new HttpError(400,"Atividade inválida.");
 const title=safe(input.title,140);if(title.length<2||!Array.isArray(input.slides)||input.slides.length<1||input.slides.length>20)throw new HttpError(400,"Informe título e de 1 a 20 slides.");
 const theme=["floresta","quadra","marfim","noturno"].includes(input.theme)?input.theme:"floresta";
 const mode=["individual","team","multidevice_team","collaborative"].includes(input.competitionMode)?input.competitionMode:"individual";
 const slides=input.slides.map((s:any,i:number)=>{
   if(!s||!["multiple_choice","true_false","poll","word_cloud","open_question","scale","info","ordering","matching"].includes(s.type)||safe(s.title,240).length<2)throw new HttpError(400,"Slide inválido.");
   const options=Array.isArray(s.options)?s.options.slice(0,6).map((o:any)=>({id:safe(o?.id,64)||crypto.randomUUID(),text:safe(o?.text,180)})):[];
   const image=typeof s.imageUrl==="string"&&/^(https:\/\/|\/(?!\/))/.test(s.imageUrl)?s.imageUrl.slice(0,500):null;
   const num=(v:any,min:number,max:number,d:number)=>Number.isInteger(v)&&v>=min&&v<=max?v:d;
   return {id:uuid(s.id)?s.id:crypto.randomUUID(),orderIndex:i,type:s.type,title:safe(s.title,240),body:safe(s.body,1000),imageUrl:image,timeLimitSec:num(s.timeLimitSec,5,300,30),points:num(s.points,0,2000,100),options,correctAnswer:s.correctAnswer??null,explanation:safe(s.explanation,600),scaleMin:num(s.scaleMin,1,5,1),scaleMax:num(s.scaleMax,3,10,5)};
 });
 return {title,description:safe(input.description,500),theme,competitionMode:mode,speedBonusEnabled:input.speedBonusEnabled===true,rankingEnabled:input.rankingEnabled!==false,slides};
}
function mapActivity(r:any,full=true){const {slides,...rest}=r.data;return {...rest,id:r.id,ownerId:r.owner_id,organizationId:null,archived:r.archived,createdAt:r.created_at,updatedAt:r.updated_at,slidesCount:slides.length,...(full?{slides:slides.map((s:any)=>({...s,activityId:r.id}))}:{})}}
async function owned(id:string,owner:string){if(!uuid(id))throw new HttpError(404,"Atividade não encontrada.");const r=(await db("bayom_activities",{id:eq(id),owner_id:eq(owner),select:"*"}))[0];if(!r)throw new HttpError(404,"Atividade não encontrada.");return r}
async function createActivity(owner:string,input:any){const data=activityData(input);const active=await db("bayom_activities",{owner_id:eq(owner),archived:"eq.false",select:"id",limit:"3"});if(active.length>=3)throw new HttpError(403,"Limite de 3 atividades ativas atingido.");const r=(await db("bayom_activities",{},"POST",{owner_id:owner,data}))[0];return mapActivity(r)}
Deno.serve(async(req)=>{
 try{
  if(!base||!anon||!secret)throw new HttpError(503,"Backend ainda não configurado.");
  const url=new URL(req.url);const route=url.pathname.split("/bayom-api/").pop()!.replace(/^\/+|\/+$/g,"");const m=req.method;
  if(route==="health"&&m==="GET")return json({ok:true,backend:"supabase",scope:"auth-activities"});
  if(!["GET","POST","PATCH","PUT","DELETE"].includes(m))throw new HttpError(405,"Método não permitido.");
  let body:any={};if(m!=="GET"&&m!=="DELETE"){const raw=await req.text();if(raw.length>500000)throw new HttpError(413,"Requisição muito grande.");if(raw)try{body=JSON.parse(raw)}catch{throw new HttpError(400,"JSON inválido.");}}
  if(m==="POST"&&(route==="auth/login"||route==="auth/register")){
   const email=safe(body.email,120).toLowerCase(),password=body.password,name=safe(body.name,80);
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof password!=="string"||password.length<1||password.length>100)throw new HttpError(400,"E-mail ou senha inválidos.");
   const register=route.endsWith("register");if(register&&(password.length<8||name.length<2))throw new HttpError(400,"Informe nome e senha de pelo menos 8 caracteres.");
   let result:any;try{result=await upstream(register?"/auth/v1/signup":"/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email,password,...(register?{data:{name}}:{})})})}catch(e){if(e instanceof HttpError&&e.status===429)throw e;throw new HttpError(register?400:401,register?"Não foi possível criar a conta. Confira o e-mail ou tente entrar.":"E-mail ou senha incorretos, ou confirmação de e-mail pendente.")}
   if(!result.access_token||!result.user?.email_confirmed_at){
    if(register)return json({confirmationRequired:true,message:"Confirme seu e-mail"},202);
    throw new HttpError(401,"Confirme seu e-mail antes de entrar.");
   }
   const user=await profile(result.user);return json({token:result.access_token,user},register?201:200,sessionHeaders(result));
  }
  if(route==="auth/forgot-password"&&m==="POST"){
   const email=safe(body.email,120).toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new HttpError(400,"Informe um e-mail válido.");
   const enc=new TextEncoder();
   const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
   const hash=Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(email)))).map(n=>n.toString(16).padStart(2,"0")).join("");
   const reserved=await upstream("/rest/v1/rpc/bayom_reserve_recovery",{method:"POST",body:JSON.stringify({p_hash:hash})},secret);
   if(reserved!==true)throw new HttpError(429,"Aguarde 60 segundos antes de solicitar outro código.");
   try{await upstream("/auth/v1/recover",{method:"POST",body:JSON.stringify({email})})}
   catch(e){if(!(e instanceof HttpError)||e.status>=500||e.status===429)throw new HttpError(e instanceof HttpError?e.status:502,"Não foi possível enviar o código agora. Tente novamente mais tarde.");}
   return json({message:"Se o e-mail estiver cadastrado, você receberá um código de recuperação."});
  }
  if(route==="auth/reset-password"&&m==="POST"){
   const email=safe(body.email,120).toLowerCase(),token=typeof body.token==="string"?body.token.trim():"",password=body.password;
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^\d{6}$/.test(token)||typeof password!=="string"||password.length<8||password.length>100)throw new HttpError(400,"Confira o e-mail, o código de seis dígitos e a nova senha.");
   let session:any;
   try{session=await upstream("/auth/v1/verify",{method:"POST",body:JSON.stringify({email,token,type:"recovery"})})}
   catch(e){if(e instanceof HttpError&&(e.status===429||e.status>=500))throw e;throw new HttpError(400,"Código inválido ou expirado. Solicite outro código.");}
   if(!session?.access_token)throw new HttpError(400,"Código inválido ou expirado.");
   try{await upstream("/auth/v1/user",{method:"PUT",body:JSON.stringify({password})},anon,session.access_token)}
   catch{throw new HttpError(400,"Não foi possível atualizar a senha. Solicite outro código e escolha uma senha diferente.");}
   try{await upstream("/auth/v1/logout?scope=global",{method:"POST"},anon,session.access_token)}catch{}
   return json({ok:true});
  }
  if(route==="auth/logout"&&m==="POST"){const token=authToken(req);if(token)try{await upstream("/auth/v1/logout",{method:"POST"},anon,token)}catch{}const h=new Headers();h.append("Set-Cookie","bayom_access=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");return json({ok:true},200,h)}
  const u=await identity(req);const owner=u.id;
  if(route==="avatar-access"&&m==="POST"){const p=await permissions(u);if(!p.customAvatar)throw new HttpError(403,"Esta conta só pode usar a biblioteca Bayom.");return json({accessToken:authToken(req)});}
  if(route==="auth/me"&&m==="GET")return json({user:await profile(u)});
  if(route==="auth/profile"&&m==="PATCH"){await profile(u);const name=safe(body.name,80);if(name.length<2)throw new HttpError(400,"Informe seu nome.");await db("bayom_profiles",{user_id:eq(owner)},"PATCH",{name,updated_at:new Date().toISOString()});return json({user:await profile(u)})}
  if(route==="auth/onboarding"&&m==="POST"){await profile(u);await db("bayom_profiles",{user_id:eq(owner)},"PATCH",{onboarding_completed:true,onboarding_goal:safe(body.goal,120),updated_at:new Date().toISOString()});return json({user:await profile(u)})}
  if(route==="auth/admin-bootstrap-status"&&m==="GET")return json({adminClaimed:true,passcodeConfigured:false});
  if(route==="activities"&&m==="GET"){const rows=await db("bayom_activities",{owner_id:eq(owner),archived:url.searchParams.get("archived")==="1"?"eq.true":"eq.false",select:"*",order:"updated_at.desc",limit:"500"});const q=(url.searchParams.get("q")||"").toLowerCase();let activities=rows.map((r:any)=>mapActivity(r,false)).filter((a:any)=>(a.title+" "+a.description).toLowerCase().includes(q));if(url.searchParams.get("sort")==="title")activities.sort((a:any,b:any)=>a.title.localeCompare(b.title));const count=await db("bayom_activities",{owner_id:eq(owner),archived:"eq.false",select:"id"});return json({activities,activeCount:count.length,limits})}
  if(route==="activities"&&m==="POST")return json({activity:await createActivity(owner,body)},201);
  const match=/^activities\/([^/]+)(?:\/(duplicate|archive))?$/.exec(route);
  if(match){const [,id,action]=match;const row=await owned(id,owner);const filters={id:eq(id),owner_id:eq(owner)};
   if(!action&&m==="GET")return json({activity:mapActivity(row)});
   if(!action&&m==="PUT"){const data=activityData(body);const updated=(await db("bayom_activities",filters,"PATCH",{data,updated_at:new Date().toISOString()}))[0];return json({activity:mapActivity(updated)})}
   if(action==="archive"&&m==="PATCH"){const archived=body.archived===true;await db("bayom_activities",filters,"PATCH",{archived,updated_at:new Date().toISOString()});return json({ok:true,archived})}
   if(action==="duplicate"&&m==="POST")return json({activity:await createActivity(owner,{...row.data,title:(row.data.title+" (cópia)").slice(0,140)})},201);
   if(!action&&m==="DELETE"){await db("bayom_activities",filters,"DELETE");return json({ok:true})}
  }
  if(route==="sessions"&&m==="GET"){const rows=await db("bayom_live_sessions",{owner_id:eq(owner),select:"id,pin,activity_id,status,created_at",limit:"50",order:"created_at.desc"});return json({sessions:rows.map((r:any)=>({id:r.id,pin:r.pin,activityId:r.activity_id,activityTitle:"Atividade",status:r.status,participantsCount:0,startedAt:r.created_at,finishedAt:null}))})}
  if(route==="reports"&&m==="GET")return json({reports:[]});
  if(route==="ai/usage"&&m==="GET")return json({used:0,limit:3,configured:false});
  throw new HttpError(501,"Esta funcionalidade ainda não está disponível.");
 }catch(e){if(e instanceof HttpError)return json({error:e.message},e.status);console.error("Bayom request failed",e instanceof Error?e.name:"unknown");return json({error:"Erro interno do backend."},500)}
});

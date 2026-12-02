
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
const REFRESH_MAX_AGE=60*60*24*30;
const cookieFlags="; HttpOnly; Secure; SameSite=Lax";
const cookieValue=(value:unknown)=>typeof value==="string"&&value.length>0&&value.length<=3800&&/^[A-Za-z0-9._~-]+$/.test(value);
function sessionHeaders(session:any){
 if(!cookieValue(session.access_token)||!cookieValue(session.refresh_token))throw new HttpError(502,"Sessão incompleta. Tente entrar novamente.");
 const h=new Headers();
 const lifetime=Math.max(1,Math.min(Math.floor(Number(session.expires_in)||3600),3600));
 h.append("Set-Cookie","bayom_access="+session.access_token+"; Path=/"+cookieFlags+"; Max-Age="+lifetime);
 h.append("Set-Cookie","bayom_refresh="+session.refresh_token+"; Path=/api/auth"+cookieFlags+"; Max-Age="+REFRESH_MAX_AGE);
 return h;
}
function clearSessionHeaders(){
 const h=new Headers();
 h.append("Set-Cookie","bayom_access=; Path=/"+cookieFlags+"; Max-Age=0");
 h.append("Set-Cookie","bayom_refresh=; Path=/api/auth"+cookieFlags+"; Max-Age=0");
 return h;
}
async function exchangeRefreshToken(req:Request){
 const refresh=cookie(req,"bayom_refresh");
 if(!cookieValue(refresh))throw new HttpError(401,"Entre novamente para iniciar uma sessão.");
 let session:any;
 try{session=await upstream("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:JSON.stringify({refresh_token:refresh})});}
 catch(e){if(e instanceof HttpError&&e.status===400)throw new HttpError(401,"Sessão expirada. Entre novamente.");throw e;}
 if(!session?.user?.email_confirmed_at||!cookieValue(session.access_token)||!cookieValue(session.refresh_token))throw new HttpError(401,"Sessão expirada. Entre novamente.");
 return session;
}
async function identity(req:Request){
 const token=authToken(req);if(!token)throw new HttpError(401,"Faça login novamente.");
 try{const u=await upstream("/auth/v1/user",{},anon,token);if(!u?.id||!u.email_confirmed_at)throw new HttpError(401,"Sessão inválida ou e-mail não confirmado.");return u}catch(e){if(e instanceof HttpError&&(e.status>=500||e.status===429))throw e;if(!(e instanceof HttpError))throw new HttpError(502,"Não foi possível verificar a sessão. Tente novamente.");throw new HttpError(401,"Sessão inválida ou e-mail não confirmado.")}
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
   return {id:uuid(s.id)?s.id:crypto.randomUUID(),orderIndex:i,type:s.type,title:safe(s.title,240),body:safe(s.body,1000),imageUrl:image,timeLimitSec:num(s.timeLimitSec,5,300,30),points:isFeedback(s)||s.type==="info"?0:num(s.points,0,2000,100),options,correctAnswer:isFeedback(s)||s.type==="info"?null:s.correctAnswer??null,explanation:safe(s.explanation,600),scaleMin:num(s.scaleMin,1,5,1),scaleMax:num(s.scaleMax,3,10,5)};
 });
 return {title,description:safe(input.description,500),theme,competitionMode:mode,speedBonusEnabled:input.speedBonusEnabled===true,rankingEnabled:input.rankingEnabled!==false,slides};
}
function mapActivity(r:any,full=true){const {slides,...rest}=r.data;return {...rest,id:r.id,ownerId:r.owner_id,organizationId:null,archived:r.archived,createdAt:r.created_at,updatedAt:r.updated_at,slidesCount:slides.length,...(full?{slides:slides.map((s:any)=>({...s,activityId:r.id}))}:{})}}
// Ignore legacy test records retained in the database; no demo runtime is supported.
const RETIRED_TEST_ACTIVITY="ca82dd70-b2c0-421d-8f3a-91798bcb731c";
const isRetiredTestRoom=(r:any)=>r?.activity_id===RETIRED_TEST_ACTIVITY;
async function owned(id:string,owner:string){if(id===RETIRED_TEST_ACTIVITY||!uuid(id))throw new HttpError(404,"Atividade não encontrada.");const r=(await db("bayom_activities",{id:eq(id),owner_id:eq(owner),select:"*"}))[0];if(!r)throw new HttpError(404,"Atividade não encontrada.");return r}
async function createActivity(owner:string,input:any){const data=activityData(input);const active=await db("bayom_activities",{owner_id:eq(owner),archived:"eq.false",select:"id",limit:"3"});if(active.length>=3)throw new HttpError(403,"Limite de 3 atividades ativas atingido.");const r=(await db("bayom_activities",{},"POST",{owner_id:owner,data}))[0];return mapActivity(r)}

const AVATAR_IDS=new Set(["aventura-coala","aventura-coelho","aventura-coruja","aventura-gato","aventura-guaxinim","aventura-pato","aventura-porquinho","aventura-raposa","aventura-sapo","aventura-urso","classicos-coelho","classicos-coruja","classicos-gato","classicos-panda","classicos-pato","classicos-porquinho","classicos-raposa","classicos-sapo","classicos-tigre","classicos-urso","esportes-coala","esportes-coruja","esportes-gato","esportes-guaxinim","esportes-panda","esportes-pato","esportes-porquinho","esportes-raposa","esportes-sapo","esportes-tigre","natal-coala","natal-coelho","natal-coruja","natal-guaxinim","natal-panda","natal-porquinho","natal-raposa","natal-sapo","natal-tigre","natal-urso","terror-coala","terror-coelho","terror-coruja","terror-gato","terror-guaxinim","terror-panda","terror-pato","terror-porquinho","terror-tigre","terror-urso"]);
const EXCLUSIVE_NAMES=new Map<string,string>([['exclusive-banana','Minions'],['exclusive-aranha','Aranha'],['exclusive-palhacinho','palhaçinho'],['exclusive-patinho','patinho amarelinho']]);
async function digest(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)))).map(n=>n.toString(16).padStart(2,"0")).join("")}
async function room(id:string){if(!uuid(id))throw new HttpError(404,"Sala não encontrada.");const r=(await db("bayom_live_sessions",{id:eq(id),select:"*"}))[0];if(!r||isRetiredTestRoom(r))throw new HttpError(404,"Sala não encontrada.");return r}
async function roomByPin(pin:string){if(!/^\d{6}$/.test(pin))throw new HttpError(400,"PIN inválido.");const r=(await db("bayom_live_sessions",{pin:eq(pin),select:"*"}))[0];if(!r||isRetiredTestRoom(r))throw new HttpError(404,"Sala não encontrada.");return r}
async function members(r:any){return await db("bayom_participants",{session_id:eq(r.id),select:"id,nickname,avatar_id,custom_avatar_data_url,created_at,last_seen_at",order:"created_at.asc",limit:"15"})}
async function player(r:any,token:unknown){if(typeof token!=="string"||!uuid(token))throw new HttpError(401,"Entre na sala novamente.");const p=(await db("bayom_participants",{session_id:eq(r.id),token_hash:eq(await digest(token)),select:"id,nickname,avatar_id"}))[0];if(!p)throw new HttpError(401,"Participante não encontrado.");return p}
async function host(req:Request,r:any){const u=await identity(req);if(u.id!==r.owner_id)throw new HttpError(403,"Somente o aplicador pode controlar esta sala.");return u}
async function changeRoom(r:any,patch:any,status=r.status){const next=await db("bayom_live_sessions",{id:eq(r.id),revision:eq(String(r.revision))},"PATCH",{status,snapshot:{...r.snapshot,...patch},revision:Number(r.revision)+1,...(status==="finished"?{finished_at:new Date().toISOString()}:{})});if(!next.length)throw new HttpError(409,"A sala foi atualizada. Tente novamente.");return next[0]}
function roomSlides(r:any){return Array.isArray(r.snapshot?.activity?.slides)?r.snapshot.activity.slides:[]}
function canonicalJson(value:any):string{
 if(Array.isArray(value))return "["+value.map(canonicalJson).join(",")+"]";
 if(value!==null&&typeof value==="object")return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonicalJson(value[k])).join(",")+"}";
 return JSON.stringify(value)??"null";
}
async function researchedAnswer(activityId:string,slide:any){
 const rows=await db("bayom_private_answer_reviews",{activity_id:eq(activityId),slide_id:eq(slide.id),select:"question_snapshot,answer_label,sources,researched_at",limit:"1"});
 const row=rows[0];
 if(!row||canonicalJson(row.question_snapshot)!==canonicalJson(slide))return null;
 return {label:row.answer_label,sources:row.sources,researchedAt:row.researched_at};
}
const isFeedback=(s:any)=>s&&s.type!=="info"&&(["poll","word_cloud","open_question","scale"].includes(s.type)||s.correctAnswer==null);
function correct(s:any,a:any){if(isFeedback(s))return false;const c=s.correctAnswer;if(c==null)return false;if(s.type==="matching"&&Array.isArray(c)&&a&&typeof a==="object")return c.every((x:any)=>a[x.id]===x.right);if(s.type==="ordering"&&Array.isArray(c)&&Array.isArray(a))return c.length===a.length&&c.every((x:any,i:number)=>x===a[i]);if(s.type==="multiple_choice"||s.type==="true_false")return String(c)===String(a);return false}
async function state(r:any){
 const snap=r.snapshot||{},activity=snap.activity||{},slides=roomSlides(r),idx=Number(snap.index??-1),s=slides[idx]||null,now=Date.now();
 const list=await members(r);
 const answers=list.length?await db("bayom_answers",{participant_id:"in.("+list.map((p:any)=>p.id).join(",")+")",select:"participant_id,slide_id,answer,score",limit:"300"}):[];
 const roster=list.map((p:any)=>({id:p.id,sessionId:r.id,nickname:p.nickname,avatarId:p.avatar_id,customAvatarDataUrl:p.custom_avatar_data_url||null,teamId:null,teamName:null,teamCode:null,score:answers.filter((a:any)=>a.participant_id===p.id).reduce((n:number,a:any)=>n+(a.score||0),0),streak:0,connected:now-Date.parse(p.last_seen_at)<20000,joinedAt:p.created_at,lastSeenAt:p.last_seen_at}));
 if(snap.demoBots===10){
  const botAvatars=Array.from(AVATAR_IDS).slice(0,10);
  for(let n=0;n<10;n++){
   const id="npc-"+(n+1);
   const played=(round:number)=>round<idx||(["reveal","leaderboard","finished"].includes(r.status)&&round===idx)||(round===idx&&r.status==="question"&&now-(snap.started||now)>1500+n*650);
   const botAnswer=(slide:any,round:number)=>((round*7+n*3)%10<4+(n%5))?slide.correctAnswer:slide.options?.find((o:any)=>o.id!==slide.correctAnswer)?.id;
   let score=0;
   for(let round=0;round<=idx;round++){const slide=slides[round];if(!slide||!played(round))continue;const val=botAnswer(slide,round);const points=correct(slide,val)?slide.points:0;score+=points;if(round===idx)answers.push({participant_id:id,slide_id:slide.id,answer:val,score:points});}
   roster.push({id,sessionId:r.id,nickname:"NPC "+String(n+1).padStart(2,"0"),avatarId:botAvatars[n],customAvatarDataUrl:null,teamId:null,teamName:null,teamCode:null,score,streak:0,connected:true,joinedAt:r.created_at,lastSeenAt:new Date(now).toISOString()});
  }
 }
 const current=answers.filter((a:any)=>a.slide_id===s?.id);
 const reveal=s&&["reveal","leaderboard","finished"].includes(r.status);
 const dist:Record<string,number>={},words:Record<string,number>={};const open:any[]=[],scales:number[]=[];
 if(reveal&&!isFeedback(s))for(const a of current){const val=a.answer;if(typeof val==="string"&&["multiple_choice","true_false","poll"].includes(s.type))dist[val]=(dist[val]||0)+1;if(s.type==="word_cloud"&&typeof val==="string")for(const w of val.toLowerCase().split(/\s+/).filter(Boolean).slice(0,20))words[w]=(words[w]||0)+1;if(s.type==="open_question"&&typeof val==="string")open.push({id:a.participant_id,nickname:roster.find((p:any)=>p.id===a.participant_id)?.nickname||"Equipe",text:val});if(s.type==="scale"&&typeof val==="number")scales.push(val)}
 const feedbackDelivery=r.status==="finished"&&slides.some(isFeedback)?((await db("bayom_feedback_reports",{session_id:eq(r.id),select:"status",limit:"1"}))[0]?.status||"pending"):"none";
 const publicSlide=s?{id:s.id,orderIndex:s.orderIndex,type:s.type,title:s.title,body:s.body,imageUrl:s.imageUrl,timeLimitSec:s.timeLimitSec,points:s.points,options:s.type==="matching"&&Array.isArray(s.correctAnswer)?s.correctAnswer.map((x:any)=>({id:x.id,text:x.left})):s.options,matchingRightPool:s.type==="matching"&&Array.isArray(s.correctAnswer)?s.correctAnswer.map((x:any)=>x.right).sort():undefined,scaleMin:s.scaleMin,scaleMax:s.scaleMax}:null;
 return {sessionId:r.id,pin:r.pin,demoMode:snap.demoBots===10,feedbackDelivery,activityTitle:activity.title||"Atividade",theme:activity.theme||"floresta",competitionMode:activity.competitionMode||"individual",speedBonusEnabled:!!activity.speedBonusEnabled,rankingEnabled:activity.rankingEnabled!==false,status:r.status,locked:!!snap.locked,currentSlideIndex:idx,totalSlides:slides.length,currentSlide:publicSlide,questionStartedAt:snap.started||null,questionEndsAt:snap.ends||null,remainingMsWhenPaused:snap.remaining||null,serverNow:now,answersCount:current.length,participants:roster,revealData:reveal?{correctAnswer:isFeedback(s)?null:s.correctAnswer,explanation:isFeedback(s)?"Feedback privado para o aplicador.":s.explanation,distribution:dist,wordCloud:Object.entries(words).map(([word,count])=>({word,count})),openResponses:open,scaleAverage:scales.length?scales.reduce((a,b)=>a+b,0)/scales.length:null}:null,leaderboard:roster.sort((a:any,b:any)=>b.score-a.score).map((p:any,i:number)=>({rank:i+1,id:p.id,name:p.nickname,avatarId:p.avatarId,customAvatarDataUrl:p.customAvatarDataUrl,score:p.score,deltaRank:0}))}
}
async function advanceClock(r:any){
 const snap=r.snapshot||{},now=Date.now(),slides=roomSlides(r);
 let patch:any=null,status=r.status;
 if(snap.demoBots===10&&r.status==="lobby"&&slides.length&&(await members(r)).length>0){patch={index:0,started:now,ends:now+5000,locked:true};status="countdown"}
 else if(r.status==="question"&&snap.ends&&now>=snap.ends){patch=snap.demoBots===10?{demoNextAt:now+7000}:{};status="reveal"}
 else if(r.status==="countdown"&&snap.ends&&now>=snap.ends){const s=slides[snap.index];if(s){patch={started:now,ends:now+s.timeLimitSec*1000};status="question"}}
 else if(snap.demoBots===10&&r.status==="reveal"&&snap.demoNextAt&&now>=snap.demoNextAt){
  if(snap.index+1>=slides.length){patch={};status="finished"}else{patch={index:snap.index+1,started:now,ends:now+3000,remaining:null,demoNextAt:null};status="countdown"}
 }
 if(!patch)return r;
 try{return await changeRoom(r,patch,status)}catch(e){if(e instanceof HttpError&&e.status===409)return await room(r.id);throw e}
}
// Participants enter by PIN without a user account.

const escapeHtml=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
function feedbackText(s:any,v:any){return s.options?.find((o:any)=>o.id===v)?.text??(typeof v==="string"||typeof v==="number"?String(v):JSON.stringify(v));}
async function getFeedbackReport(r:any){
 const filters={session_id:eq(r.id),owner_id:eq(r.owner_id)};
 const previous=(await db("bayom_feedback_reports",{...filters,select:"*",limit:"1"}))[0];if(previous)return previous;
 const slides=roomSlides(r).filter(isFeedback);if(!slides.length)return null;
 const people=await members(r);
 const answers=people.length?await db("bayom_answers",{participant_id:"in.("+people.map((x:any)=>x.id).join(",")+")",select:"slide_id,answer",limit:"300"}):[];
 const body=slides.map((s:any)=>{
  const vals=answers.filter((a:any)=>a.slide_id===s.id).map((a:any)=>feedbackText(s,a.answer));
  const counts=new Map<string,number>();for(const v of vals)counts.set(v,(counts.get(v)||0)+1);
  const result=s.type==="poll"||s.type==="scale"?"<table><tr><th>Resposta</th><th>Quantidade</th></tr>"+Array.from(counts).map(([k,v])=>"<tr><td>"+escapeHtml(k)+"</td><td>"+v+"</td></tr>").join("")+"</table>":"<ul>"+vals.map((v:any)=>"<li>"+escapeHtml(v)+"</li>").join("")+"</ul>";
  return "<section><h2>"+escapeHtml(s.title)+"</h2><p>"+vals.length+" resposta(s) de "+people.length+" participante(s).</p>"+(vals.length?result:"<p>Sem respostas.</p>")+"</section>";
 }).join("");
 const document='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Feedback Bayom</title><style>body{font:16px/1.6 system-ui;max-width:850px;margin:40px auto;padding:24px;color:#102e24}h1,h2{color:#235c41}section{border-top:1px solid #ddd;padding:12px 0;break-inside:avoid}table{border-collapse:collapse;width:100%}th,td{padding:8px;border:1px solid #ddd;text-align:left}li{overflow-wrap:anywhere}</style><h1>Bayom | Relatório de feedback</h1><p>'+escapeHtml(r.snapshot.activity.title)+' · PIN '+escapeHtml(r.pin)+'</p><p>Encerramento: '+escapeHtml(r.finished_at)+'</p><p>Documento privado. Respostas sem nota; nomes e identificadores omitidos. Respostas livres podem conter dados informados pelos participantes.</p>'+body+'</html>';
 try{return (await db("bayom_feedback_reports",{},"POST",{session_id:r.id,owner_id:r.owner_id,document,status:"pending"}))[0]}catch(e){const found=(await db("bayom_feedback_reports",{...filters,select:"*",limit:"1"}))[0];if(found)return found;throw e;}
}
function base64(v:string){const bytes=new TextEncoder().encode(v);let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);}
async function deliverFeedback(r:any,u:any){
 const report=await getFeedbackReport(r);if(!report||report.status==="sent"||r.snapshot?.demoBots===10)return report;
 const key=Deno.env.get("RESEND_API_KEY"),from=Deno.env.get("BAYOM_FEEDBACK_FROM");
 if(!key||!from||!u.email_confirmed_at||!u.email)return report;
 if(!["pending","failed"].includes(report.status))return report;
 const filters={session_id:eq(r.id),owner_id:eq(r.owner_id)};
 const claim=(await db("bayom_feedback_reports",{...filters,status:eq(report.status)},"PATCH",{status:"sending",updated_at:new Date().toISOString()}))[0];if(!claim)return report;
 try{
  const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"bayom-feedback-"+r.id},body:JSON.stringify({from,to:[u.email],subject:"Bayom — Relatório de feedback",text:"O documento privado de feedback está anexado.",attachments:[{filename:"bayom-feedback-"+r.pin+".html",content:base64(report.document)}]}),signal:AbortSignal.timeout(6000)});
  if(!res.ok){if(res.status>=500||res.status===409)return claim;return (await db("bayom_feedback_reports",filters,"PATCH",{status:"failed",updated_at:new Date().toISOString()}))[0]}
  const result=await res.json();if(!result.id)return claim;
  return (await db("bayom_feedback_reports",filters,"PATCH",{status:"sent",provider_id:result.id,updated_at:new Date().toISOString()}))[0];
 }catch{return claim;}
}

async function sessionRoutes(req:Request,route:string,m:string,body:any,url:URL):Promise<Response|null>{
 if(route==="sessions"&&m==="POST"){const u=await identity(req);const a=await owned(String(body.activityId||""),u.id);if(a.archived)throw new HttpError(400,"Atividade arquivada.");if(!["individual","team","collaborative"].includes(a.data.competitionMode))throw new HttpError(400,"O modo de equipes em vários dispositivos ainda não está disponível.");for(let i=0;i<5;i++){const pin=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);try{const r=(await db("bayom_live_sessions",{},"POST",{owner_id:u.id,activity_id:a.id,pin,status:"lobby",snapshot:{activity:a.data,index:-1,locked:false}}))[0];return json({sessionId:r.id,pin:r.pin},201)}catch(e){if(i===4)throw e}}throw new HttpError(503,"Não foi possível criar a sala.")}
 const lookup=/^sessions\/lookup\/(\d{6})$/.exec(route);
 if(lookup&&m==="GET"){const original=await roomByPin(lookup[1]);const r=await advanceClock(original);if(r.status==="finished")throw new HttpError(400,"Esta sala foi encerrada. Solicite outro PIN.");const list=await members(r);return json({sessionId:r.id,pin:r.pin,activityTitle:r.snapshot.activity?.title||"Atividade",competitionMode:r.snapshot.activity?.competitionMode||"individual",locked:!!r.snapshot.locked,usedAvatarIds:list.map((p:any)=>p.avatar_id),usedNicknames:list.map((p:any)=>p.nickname)})}
 if(route==="sessions/join"&&m==="POST"){let r=await roomByPin(String(body.pin||""));r=await advanceClock(r);if(body.participantToken){const p=await player(r,body.participantToken);await db("bayom_participants",{id:eq(p.id)},"PATCH",{last_seen_at:new Date().toISOString()});return json({sessionId:r.id,participantId:p.id,participantToken:body.participantToken,teamCode:null,state:await state(r)})}if(r.status!=="lobby"||r.snapshot.locked)throw new HttpError(400,"A entrada nesta sala está fechada.");const avatar=String(body.avatarId||"");const exclusiveName=EXCLUSIVE_NAMES.get(avatar);let nickname=safe(body.nickname,28);if(exclusiveName){const u=await identity(req);if(u.email?.toLowerCase()!=="gustavonirch@gmail.com"||!(await permissions(u)).customAvatar)throw new HttpError(403,"Este personagem é exclusivo de outra conta.");nickname=exclusiveName;}let photo=null;if(nickname.length<2)throw new HttpError(400,"Informe um nome com pelo menos dois caracteres.");if(avatar==="custom"){const u=await identity(req);if(!(await permissions(u)).customAvatar)throw new HttpError(403,"Foto personalizada não autorizada.");if(typeof body.customAvatarDataUrl!=="string"||body.customAvatarDataUrl.length>180000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body.customAvatarDataUrl))throw new HttpError(400,"Imagem inválida.");photo=body.customAvatarDataUrl}else if(!exclusiveName&&!AVATAR_IDS.has(avatar))throw new HttpError(400,"Escolha um avatar da biblioteca.");const list=await members(r);if(r.snapshot.demoBots===10&&list.length>=1)throw new HttpError(403,"Esta demonstração aceita apenas um jogador real.");if(list.length>=15)throw new HttpError(403,"A sala está cheia.");if(list.some((p:any)=>p.nickname.toLowerCase()===nickname.toLowerCase()))throw new HttpError(400,"Esse nome já está em uso.");const token=crypto.randomUUID();const p=(await db("bayom_participants",{},"POST",{session_id:r.id,nickname,avatar_id:avatar,custom_avatar_data_url:photo,token_hash:await digest(token)}))[0];if(r.snapshot.demoBots===10)r=await advanceClock(r);return json({sessionId:r.id,participantId:p.id,participantToken:token,teamCode:null,state:await state(r)},201)}
 const sm=/^sessions\/([^/]+)(?:\/(public-state|control|answers|preview-answer|feedback-report))?$/.exec(route);if(!sm)return null;
 let r=await room(sm[1]);const action=sm[2];
 if(action==="feedback-report"&&(m==="GET"||m==="POST")){
  const u=await host(req,r);if(r.status!=="finished")throw new HttpError(409,"Encerre a atividade primeiro.");
  const report=m==="POST"?await deliverFeedback(r,u):await getFeedbackReport(r);
  return json({document:report?.document||null,status:report?.status||"none"});
 }
 if(action==="preview-answer"&&m==="POST"){
  // Never include the preview in public state or enable it in real competitions.
  const u=await identity(req);
  if(u.email?.toLowerCase()!=="gustavonirch@gmail.com"||u.id!==r.owner_id||r.snapshot?.demoBots!==10)throw new HttpError(403,"Prévia disponível apenas ao responsável pela demonstração.");
  await player(r,body.participantToken);
  r=await advanceClock(r);
  const s=roomSlides(r)[r.snapshot.index];
  if(r.status!=="question"||!s||s.id!==body.slideId)throw new HttpError(409,"A rodada mudou.");
  const researched=await researchedAnswer(r.activity_id,s);
  if(researched)return json({slideId:s.id,...researched});
  let label:string|null=null;
  if(s.type==="multiple_choice"||s.type==="true_false"){
   const i=(s.options||[]).findIndex((o:any)=>String(o.id)===String(s.correctAnswer));
   if(i>=0)label=String.fromCharCode(65+i)+" — "+String(s.options[i].text);
  }else if(s.type==="ordering"&&Array.isArray(s.correctAnswer)){
   label=s.correctAnswer.map((id:any)=>s.options?.find((o:any)=>o.id===id)?.text||String(id)).join(" → ");
  }else if(s.type==="matching"&&Array.isArray(s.correctAnswer)){
   label=s.correctAnswer.map((pair:any)=>String(pair.left)+" → "+String(pair.right)).join(" · ");
  }
  return json({slideId:s.id,label:label||"Esta rodada não possui resposta correta definida."});
 }
 if(m==="GET"&&(!action||action==="public-state")){if(action==="public-state"&&url.searchParams.has("token")){const p=await player(r,url.searchParams.get("token"));if(Date.now()-Date.parse((await db("bayom_participants",{id:eq(p.id),select:"last_seen_at"}))[0]?.last_seen_at)>10000)await db("bayom_participants",{id:eq(p.id)},"PATCH",{last_seen_at:new Date().toISOString()})}else await host(req,r);r=await advanceClock(r);return json({state:await state(r),...(!action?{hostSlides:roomSlides(r).map((s:any)=>({...s,activityId:r.activity_id}))}:{})})}
 if(action==="answers"&&m==="POST"){const p=await player(r,body.participantToken);r=await advanceClock(r);const s=roomSlides(r)[r.snapshot.index];if(r.status!=="question"||!s||s.id!==body.slideId||Date.now()>=r.snapshot.ends)throw new HttpError(400,"Esta rodada não está aceitando respostas.");const a=body.answer;if(a===undefined||a===null||JSON.stringify(a).length>4000)throw new HttpError(400,"Resposta inválida.");if(["multiple_choice","true_false","poll"].includes(s.type)&&!s.options.some((o:any)=>o.id===a))throw new HttpError(400,"Alternativa inválida.");if(s.type==="scale"&&(!Number.isInteger(a)||a<s.scaleMin||a>s.scaleMax))throw new HttpError(400,"Valor inválido.");if(["word_cloud","open_question"].includes(s.type)&&typeof a!=="string")throw new HttpError(400,"Resposta inválida.");const existing=(await db("bayom_answers",{participant_id:eq(p.id),slide_id:eq(s.id),select:"id"}))[0];if(existing)return json({ok:true});try{await db("bayom_answers",{},"POST",{participant_id:p.id,slide_id:s.id,answer:a,score:correct(s,a)?s.points:0})}catch(e){const check=(await db("bayom_answers",{participant_id:eq(p.id),slide_id:eq(s.id),select:"id"}))[0];if(!check)throw e}return json({ok:true})}
 if(action==="control"&&m==="POST"){const controller=await host(req,r);r=await advanceClock(r);const snap=r.snapshot,slides=roomSlides(r),now=Date.now();const a=String(body.action||"");
 const start=(index:number)=>changeRoom(r,{index,started:now,ends:now+3000,remaining:null},"countdown");
 if(a==="toggle_lock"&&r.status!=="finished")r=await changeRoom(r,{locked:!snap.locked});
 else if(a==="start"&&r.status==="lobby"&&slides.length)r=await start(0);
 else if(a==="skip_countdown"&&r.status==="countdown")r=await changeRoom(r,{started:now,ends:now+slides[snap.index].timeLimitSec*1000},"question");
 else if(a==="pause"&&r.status==="question")r=await changeRoom(r,{remaining:Math.max(0,snap.ends-now)},"paused");
 else if(a==="resume"&&r.status==="paused")r=await changeRoom(r,{ends:now+snap.remaining,remaining:null},"question");
 else if(a==="reveal"&&["question","paused"].includes(r.status))r=await changeRoom(r,{},"reveal");
 else if(a==="leaderboard"&&r.status==="reveal")r=await changeRoom(r,{},"leaderboard");
 else if(a==="next"&&["reveal","leaderboard"].includes(r.status))r=snap.index+1<slides.length?await start(snap.index+1):await changeRoom(r,{},"finished");
 else if(a==="finish"&&r.status!=="finished")r=await changeRoom(r,{},"finished");
 else if(a==="kick_participant"&&r.status==="lobby"&&uuid(String(body.participantId||"")))await db("bayom_participants",{id:eq(body.participantId),session_id:eq(r.id)},"DELETE");
 else throw new HttpError(400,"Comando indisponível neste momento.");
 if(r.status==="finished"&&roomSlides(r).some(isFeedback)&&r.snapshot?.demoBots!==10){try{await deliverFeedback(r,controller)}catch{console.error("Feedback report pending");}}
 return json({state:await state(r)})}
 return null;
}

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
  if(route==="auth/refresh"&&m==="POST"){
   try{
    const session=await exchangeRefreshToken(req);
    return json({token:session.access_token},200,sessionHeaders(session));
   }catch(e){
    if(e instanceof HttpError&&e.status===401)return json({error:e.message},401,clearSessionHeaders());
    throw e;
   }
  }
  if(route==="auth/logout"&&m==="POST"){
   let token=authToken(req);
   if(cookie(req,"bayom_refresh"))try{token=(await exchangeRefreshToken(req)).access_token}catch{}
   if(token)try{await upstream("/auth/v1/logout?scope=local",{method:"POST"},anon,token)}catch{}
   return json({ok:true},200,clearSessionHeaders());
  }
  const live=await sessionRoutes(req,route,m,body,url);if(live)return live;
  const u=await identity(req);const owner=u.id;
  if(route==="avatar-access"&&m==="POST"){const p=await permissions(u);if(!p.customAvatar)throw new HttpError(403,"Esta conta só pode usar a biblioteca Bayom.");return json({accessToken:authToken(req)});}
  if(route==="auth/me"&&m==="GET")return json({user:await profile(u)});
  if(route==="auth/profile"&&m==="PATCH"){await profile(u);const name=safe(body.name,80);if(name.length<2)throw new HttpError(400,"Informe seu nome.");await db("bayom_profiles",{user_id:eq(owner)},"PATCH",{name,updated_at:new Date().toISOString()});return json({user:await profile(u)})}
  if(route==="auth/onboarding"&&m==="POST"){await profile(u);await db("bayom_profiles",{user_id:eq(owner)},"PATCH",{onboarding_completed:true,onboarding_goal:safe(body.goal,120),updated_at:new Date().toISOString()});return json({user:await profile(u)})}
  if(route==="auth/admin-bootstrap-status"&&m==="GET")return json({adminClaimed:true,passcodeConfigured:false});
  const shared=/^shared-models\/([0-9a-f-]{36})$/.exec(route);
  if(shared&&(m==="GET"||m==="POST")){
   if(!uuid(shared[1])||!(await permissions(u)).panelAccess)throw new HttpError(403,"Acesso de aplicador necessário.");
   const item=(await db("bayom_shared_models",{token:eq(shared[1]),select:"model",limit:"1"}))[0];if(!item)throw new HttpError(404,"Link inválido ou revogado.");
   if(m==="GET")return json({title:item.model.title,description:item.model.description,rounds:item.model.slides.length});
   return json({activity:await createActivity(owner,{...item.model,slides:item.model.slides.map((s:any)=>({...s,id:crypto.randomUUID()}))})},201);
  }
  if(route==="activities"&&m==="GET"){const rows=await db("bayom_activities",{owner_id:eq(owner),archived:url.searchParams.get("archived")==="1"?"eq.true":"eq.false",select:"*",order:"updated_at.desc",limit:"500"});const q=(url.searchParams.get("q")||"").toLowerCase();let activities=rows.filter((r:any)=>r.id!==RETIRED_TEST_ACTIVITY).map((r:any)=>mapActivity(r,false)).filter((a:any)=>(a.title+" "+a.description).toLowerCase().includes(q));if(url.searchParams.get("sort")==="title")activities.sort((a:any,b:any)=>a.title.localeCompare(b.title));const count=await db("bayom_activities",{owner_id:eq(owner),archived:"eq.false",select:"id"});return json({activities,activeCount:count.length,limits})}
  if(route==="activities"&&m==="POST")return json({activity:await createActivity(owner,body)},201);
  const match=/^activities\/([^/]+)(?:\/(duplicate|archive|answer-review|share))?$/.exec(route);
  if(match){const [,id,action]=match;const row=await owned(id,owner);const filters={id:eq(id),owner_id:eq(owner)};
   if(action==="share"&&m==="POST"){
    if(row.archived)throw new HttpError(400,"Atividade arquivada.");
    if(!(await permissions(u)).panelAccess)throw new HttpError(403,"Acesso de aplicador necessário.");
    const clean=activityData(row.data);
    const previous=(await db("bayom_shared_models",{activity_id:eq(id),owner_id:eq(owner),select:"token",limit:"1"}))[0];
    let token=previous?.token;
    if(previous)await db("bayom_shared_models",{activity_id:eq(id),owner_id:eq(owner)},"PATCH",{model:clean});
    else token=(await db("bayom_shared_models",{},"POST",{activity_id:id,owner_id:owner,model:clean}))[0].token;
    return json({token});
   }
   if(action==="share"&&m==="DELETE"){await db("bayom_shared_models",{activity_id:eq(id),owner_id:eq(owner)},"DELETE");return json({ok:true});}
   if(action==="answer-review"&&m==="POST"){
    if(u.email?.toLowerCase()!=="gustavonirch@gmail.com")throw new HttpError(403,"Revisão privada indisponível.");
    const slide=(row.data.slides||[]).find((s:any)=>s.id===body.slideId);
    if(!slide)throw new HttpError(404,"Salve e reabra a apresentação.");
    const review=await researchedAnswer(id,slide);
    return json({slideId:slide.id,review});
   }
   if(!action&&m==="GET")return json({activity:mapActivity(row)});
   if(!action&&m==="PUT"){const data=activityData(body);const updated=(await db("bayom_activities",filters,"PATCH",{data,updated_at:new Date().toISOString()}))[0];return json({activity:mapActivity(updated)})}
   if(action==="archive"&&m==="PATCH"){const archived=body.archived===true;if(archived)await db("bayom_shared_models",{activity_id:eq(id),owner_id:eq(owner)},"DELETE");await db("bayom_activities",filters,"PATCH",{archived,updated_at:new Date().toISOString()});return json({ok:true,archived})}
   if(action==="duplicate"&&m==="POST")return json({activity:await createActivity(owner,{...row.data,title:(row.data.title+" (cópia)").slice(0,140)})},201);
   if(!action&&m==="DELETE"){await db("bayom_activities",filters,"DELETE");return json({ok:true})}
  }
  if(route==="sessions"&&m==="GET"){const rows=await db("bayom_live_sessions",{owner_id:eq(owner),select:"id,pin,activity_id,status,created_at,snapshot,finished_at",limit:"50",order:"created_at.desc"});return json({sessions:rows.filter((r:any)=>!isRetiredTestRoom(r)).map((r:any)=>({id:r.id,pin:r.pin,activityId:r.activity_id,activityTitle:r.snapshot?.activity?.title||"Atividade",status:r.status,participantsCount:0,startedAt:r.created_at,finishedAt:r.finished_at}))})}
  if(route==="reports"&&m==="GET")return json({reports:[]});
  if(route==="ai/usage"&&m==="GET")return json({used:0,limit:3,configured:false});
  throw new HttpError(501,"Esta funcionalidade ainda não está disponível.");
 }catch(e){if(e instanceof HttpError)return json({error:e.message},e.status);console.error("Bayom request failed",e instanceof Error?e.name:"unknown");return json({error:"Erro interno do backend."},500)}
});

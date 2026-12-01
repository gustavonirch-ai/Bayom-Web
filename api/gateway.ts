import type { IncomingMessage, ServerResponse } from 'node:http';
import { BAYOM_AVATARS } from '../src/data/avatars';
import { BAYOM_PLANS } from '../src/data/plans';
import { BAYOM_TEMPLATES } from '../src/data/templates';

type Request = IncomingMessage & {body?: unknown; query?: Record<string,string|string[]>};
export default async function gateway(req:Request,res:ServerResponse) {
  const reply=(status:number,body:unknown)=>{
    res.statusCode=status;
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    res.end(JSON.stringify(body));
  };
  const incoming=new URL(req.url||'/','https://bayom.invalid');
  const parameter=req.query?.__bayom_path;
  const route=typeof parameter==='string'?parameter:incoming.searchParams.get('__bayom_path')||incoming.pathname.replace(/^\/api\//,'');
  if(!/^[a-zA-Z0-9_/-]+$/.test(route)||route.includes('//'))return reply(400,{error:'Rota inválida.'});
  incoming.searchParams.delete('__bayom_path');
  const configured=process.env.BAYOM_BACKEND_URL;
  if(!configured){
    if(req.method==='GET'){
      if(route==='avatars')return reply(200,{avatars:BAYOM_AVATARS});
      if(route==='plans')return reply(200,{plans:BAYOM_PLANS});
      if(route==='templates')return reply(200,{templates:BAYOM_TEMPLATES});
      if(route==='auth/me')return reply(401,{error:'Sessão não autenticada.'});
    }
    return reply(503,{error:'Backend Bayom ainda não configurado. As partidas e contas estarão disponíveis após a conexão do servidor persistente.'});
  }
  try {
    const origin=new URL(configured);
    if(origin.protocol!=='https:'||origin.username||origin.password)throw new Error('Invalid backend URL');
    const target=new URL('/api/'+route,origin.origin);
    target.search=incoming.search;
    const headers=new Headers();
    for(const key of ['content-type','accept','authorization','cookie','stripe-signature']){
      const value=req.headers[key];if(typeof value==='string')headers.set(key,value);
    }
    let body: string | Buffer | undefined;
    if(req.method!=='GET'&&req.method!=='HEAD'){
      if(Buffer.isBuffer(req.body))body=req.body;
      else if(typeof req.body==='string')body=req.body;
      else if(req.body!==undefined)body=JSON.stringify(req.body);
      else {const parts:Buffer[]=[];let size=0;for await(const chunk of req){const b=Buffer.from(chunk);size+=b.length;if(size>2*1024*1024)return reply(413,{error:'Requisição muito grande.'});parts.push(b);}body=Buffer.concat(parts);}
    }
    const upstream=await fetch(target,{method:req.method,headers,body:body as BodyInit|undefined,redirect:'manual',signal:AbortSignal.timeout(15000)});
    res.statusCode=upstream.status;
    for(const key of ['content-type','content-disposition','location']){const value=upstream.headers.get(key);if(value)res.setHeader(key,value);}
    res.setHeader('Cache-Control','no-store');
    const cookies=upstream.headers.getSetCookie();if(cookies.length)res.setHeader('Set-Cookie',cookies);
    res.end(Buffer.from(await upstream.arrayBuffer()));
  }catch{return reply(502,{error:'Não foi possível acessar o backend Bayom.'});}
}

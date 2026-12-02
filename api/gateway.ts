import type { IncomingMessage, ServerResponse } from 'node:http';

// Catalog snapshot from src/data; no runtime relative imports in the Vercel function.
const BAYOM_AVATARS = [
  {
    "id": "aventura-coala",
    "animal": "Coala",
    "theme": "Aventura",
    "name": "Coala · Aventura",
    "imageUrl": "/images/equipes/aventura/coala.webp"
  },
  {
    "id": "aventura-coelho",
    "animal": "Coelho",
    "theme": "Aventura",
    "name": "Coelho · Aventura",
    "imageUrl": "/images/equipes/aventura/coelho.webp"
  },
  {
    "id": "aventura-coruja",
    "animal": "Coruja",
    "theme": "Aventura",
    "name": "Coruja · Aventura",
    "imageUrl": "/images/equipes/aventura/coruja.webp"
  },
  {
    "id": "aventura-gato",
    "animal": "Gato",
    "theme": "Aventura",
    "name": "Gato · Aventura",
    "imageUrl": "/images/equipes/aventura/gato.webp"
  },
  {
    "id": "aventura-guaxinim",
    "animal": "Guaxinim",
    "theme": "Aventura",
    "name": "Guaxinim · Aventura",
    "imageUrl": "/images/equipes/aventura/guaxinim.webp"
  },
  {
    "id": "aventura-pato",
    "animal": "Pato",
    "theme": "Aventura",
    "name": "Pato · Aventura",
    "imageUrl": "/images/equipes/aventura/pato.webp"
  },
  {
    "id": "aventura-porquinho",
    "animal": "Porquinho",
    "theme": "Aventura",
    "name": "Porquinho · Aventura",
    "imageUrl": "/images/equipes/aventura/porquinho.webp"
  },
  {
    "id": "aventura-raposa",
    "animal": "Raposa",
    "theme": "Aventura",
    "name": "Raposa · Aventura",
    "imageUrl": "/images/equipes/aventura/raposa.webp"
  },
  {
    "id": "aventura-sapo",
    "animal": "Sapo",
    "theme": "Aventura",
    "name": "Sapo · Aventura",
    "imageUrl": "/images/equipes/aventura/sapo.webp"
  },
  {
    "id": "aventura-urso",
    "animal": "Urso",
    "theme": "Aventura",
    "name": "Urso · Aventura",
    "imageUrl": "/images/equipes/aventura/urso.webp"
  },
  {
    "id": "classicos-coelho",
    "animal": "Coelho",
    "theme": "Clássicos",
    "name": "Coelho · Clássicos",
    "imageUrl": "/images/equipes/classicos/coelho.webp"
  },
  {
    "id": "classicos-coruja",
    "animal": "Coruja",
    "theme": "Clássicos",
    "name": "Coruja · Clássicos",
    "imageUrl": "/images/equipes/classicos/coruja.webp"
  },
  {
    "id": "classicos-gato",
    "animal": "Gato",
    "theme": "Clássicos",
    "name": "Gato · Clássicos",
    "imageUrl": "/images/equipes/classicos/gato.webp"
  },
  {
    "id": "classicos-panda",
    "animal": "Panda",
    "theme": "Clássicos",
    "name": "Panda · Clássicos",
    "imageUrl": "/images/equipes/classicos/panda.webp"
  },
  {
    "id": "classicos-pato",
    "animal": "Pato",
    "theme": "Clássicos",
    "name": "Pato · Clássicos",
    "imageUrl": "/images/equipes/classicos/pato.webp"
  },
  {
    "id": "classicos-porquinho",
    "animal": "Porquinho",
    "theme": "Clássicos",
    "name": "Porquinho · Clássicos",
    "imageUrl": "/images/equipes/classicos/porquinho.webp"
  },
  {
    "id": "classicos-raposa",
    "animal": "Raposa",
    "theme": "Clássicos",
    "name": "Raposa · Clássicos",
    "imageUrl": "/images/equipes/classicos/raposa.webp"
  },
  {
    "id": "classicos-sapo",
    "animal": "Sapo",
    "theme": "Clássicos",
    "name": "Sapo · Clássicos",
    "imageUrl": "/images/equipes/classicos/sapo.webp"
  },
  {
    "id": "classicos-tigre",
    "animal": "Tigre",
    "theme": "Clássicos",
    "name": "Tigre · Clássicos",
    "imageUrl": "/images/equipes/classicos/tigre.webp"
  },
  {
    "id": "classicos-urso",
    "animal": "Urso",
    "theme": "Clássicos",
    "name": "Urso · Clássicos",
    "imageUrl": "/images/equipes/classicos/urso.webp"
  },
  {
    "id": "esportes-coala",
    "animal": "Coala",
    "theme": "Esportes",
    "name": "Coala · Esportes",
    "imageUrl": "/images/equipes/esportes/coala.webp"
  },
  {
    "id": "esportes-coruja",
    "animal": "Coruja",
    "theme": "Esportes",
    "name": "Coruja · Esportes",
    "imageUrl": "/images/equipes/esportes/coruja.webp"
  },
  {
    "id": "esportes-gato",
    "animal": "Gato",
    "theme": "Esportes",
    "name": "Gato · Esportes",
    "imageUrl": "/images/equipes/esportes/gato.webp"
  },
  {
    "id": "esportes-guaxinim",
    "animal": "Guaxinim",
    "theme": "Esportes",
    "name": "Guaxinim · Esportes",
    "imageUrl": "/images/equipes/esportes/guaxinim.webp"
  },
  {
    "id": "esportes-panda",
    "animal": "Panda",
    "theme": "Esportes",
    "name": "Panda · Esportes",
    "imageUrl": "/images/equipes/esportes/panda.webp"
  },
  {
    "id": "esportes-pato",
    "animal": "Pato",
    "theme": "Esportes",
    "name": "Pato · Esportes",
    "imageUrl": "/images/equipes/esportes/pato.webp"
  },
  {
    "id": "esportes-porquinho",
    "animal": "Porquinho",
    "theme": "Esportes",
    "name": "Porquinho · Esportes",
    "imageUrl": "/images/equipes/esportes/porquinho.webp"
  },
  {
    "id": "esportes-raposa",
    "animal": "Raposa",
    "theme": "Esportes",
    "name": "Raposa · Esportes",
    "imageUrl": "/images/equipes/esportes/raposa.webp"
  },
  {
    "id": "esportes-sapo",
    "animal": "Sapo",
    "theme": "Esportes",
    "name": "Sapo · Esportes",
    "imageUrl": "/images/equipes/esportes/sapo.webp"
  },
  {
    "id": "esportes-tigre",
    "animal": "Tigre",
    "theme": "Esportes",
    "name": "Tigre · Esportes",
    "imageUrl": "/images/equipes/esportes/tigre.webp"
  },
  {
    "id": "natal-coala",
    "animal": "Coala",
    "theme": "Natal",
    "name": "Coala · Natal",
    "imageUrl": "/images/equipes/natal/coala.webp"
  },
  {
    "id": "natal-coelho",
    "animal": "Coelho",
    "theme": "Natal",
    "name": "Coelho · Natal",
    "imageUrl": "/images/equipes/natal/coelho.webp"
  },
  {
    "id": "natal-coruja",
    "animal": "Coruja",
    "theme": "Natal",
    "name": "Coruja · Natal",
    "imageUrl": "/images/equipes/natal/coruja.webp"
  },
  {
    "id": "natal-guaxinim",
    "animal": "Guaxinim",
    "theme": "Natal",
    "name": "Guaxinim · Natal",
    "imageUrl": "/images/equipes/natal/guaxinim.webp"
  },
  {
    "id": "natal-panda",
    "animal": "Panda",
    "theme": "Natal",
    "name": "Panda · Natal",
    "imageUrl": "/images/equipes/natal/panda.webp"
  },
  {
    "id": "natal-porquinho",
    "animal": "Porquinho",
    "theme": "Natal",
    "name": "Porquinho · Natal",
    "imageUrl": "/images/equipes/natal/porquinho.webp"
  },
  {
    "id": "natal-raposa",
    "animal": "Raposa",
    "theme": "Natal",
    "name": "Raposa · Natal",
    "imageUrl": "/images/equipes/natal/raposa.webp"
  },
  {
    "id": "natal-sapo",
    "animal": "Sapo",
    "theme": "Natal",
    "name": "Sapo · Natal",
    "imageUrl": "/images/equipes/natal/sapo.webp"
  },
  {
    "id": "natal-tigre",
    "animal": "Tigre",
    "theme": "Natal",
    "name": "Tigre · Natal",
    "imageUrl": "/images/equipes/natal/tigre.webp"
  },
  {
    "id": "natal-urso",
    "animal": "Urso",
    "theme": "Natal",
    "name": "Urso · Natal",
    "imageUrl": "/images/equipes/natal/urso.webp"
  },
  {
    "id": "terror-coala",
    "animal": "Coala",
    "theme": "Terror",
    "name": "Coala · Terror",
    "imageUrl": "/images/equipes/terror/coala.webp"
  },
  {
    "id": "terror-coelho",
    "animal": "Coelho",
    "theme": "Terror",
    "name": "Coelho · Terror",
    "imageUrl": "/images/equipes/terror/coelho.webp"
  },
  {
    "id": "terror-coruja",
    "animal": "Coruja",
    "theme": "Terror",
    "name": "Coruja · Terror",
    "imageUrl": "/images/equipes/terror/coruja.webp"
  },
  {
    "id": "terror-gato",
    "animal": "Gato",
    "theme": "Terror",
    "name": "Gato · Terror",
    "imageUrl": "/images/equipes/terror/gato.webp"
  },
  {
    "id": "terror-guaxinim",
    "animal": "Guaxinim",
    "theme": "Terror",
    "name": "Guaxinim · Terror",
    "imageUrl": "/images/equipes/terror/guaxinim.webp"
  },
  {
    "id": "terror-panda",
    "animal": "Panda",
    "theme": "Terror",
    "name": "Panda · Terror",
    "imageUrl": "/images/equipes/terror/panda.webp"
  },
  {
    "id": "terror-pato",
    "animal": "Pato",
    "theme": "Terror",
    "name": "Pato · Terror",
    "imageUrl": "/images/equipes/terror/pato.webp"
  },
  {
    "id": "terror-porquinho",
    "animal": "Porquinho",
    "theme": "Terror",
    "name": "Porquinho · Terror",
    "imageUrl": "/images/equipes/terror/porquinho.webp"
  },
  {
    "id": "terror-tigre",
    "animal": "Tigre",
    "theme": "Terror",
    "name": "Tigre · Terror",
    "imageUrl": "/images/equipes/terror/tigre.webp"
  },
  {
    "id": "terror-urso",
    "animal": "Urso",
    "theme": "Terror",
    "name": "Urso · Terror",
    "imageUrl": "/images/equipes/terror/urso.webp"
  }
];

const BAYOM_PLANS = [
  {
    id: 'free', name: 'Free', audience: 'Para começar', priceMonthlyCents: 0,
    priceLabel: 'R$ 0/mês', maxActiveActivities: 3, maxTeamsPerSession: 15,
    maxQuestionsPerActivity: 20, aiMonthlyLimit: 3, maxHosts: 1,
    features: ['3 atividades ativas', 'Até 15 equipes por sessão', '20 perguntas por atividade', 'Biblioteca de mascotes'],
  },
  {
    id: 'pro', name: 'Pro', audience: 'Para aplicadores', priceMonthlyCents: 2990,
    priceLabel: 'R$ 29,90/mês', maxActiveActivities: 50, maxTeamsPerSession: 100,
    maxQuestionsPerActivity: 50, aiMonthlyLimit: 30, maxHosts: 1,
    features: ['50 atividades ativas', 'Até 100 equipes por sessão', '50 perguntas por atividade', 'Relatórios e biblioteca completa'],
  },
  {
    id: 'escola', name: 'Escola', audience: 'Para instituições', priceMonthlyCents: 9990,
    priceLabel: 'R$ 99,90/mês', maxActiveActivities: 200, maxTeamsPerSession: 200,
    maxQuestionsPerActivity: 100, aiMonthlyLimit: 100, maxHosts: 10,
    features: ['200 atividades ativas', 'Até 200 equipes por sessão', '100 perguntas por atividade', 'Até 10 aplicadores', 'Gestão institucional'],
  },
];


function question(title: string, choices: string[], correct: number, explanation: string) {
  const options = choices.map((text, i) => ({ id: 'opt-' + (i + 1), text }));
  return { type: 'multiple_choice', title, body: '', imageUrl: null, timeLimitSec: 30,
    points: 100, options, correctAnswer: [options[correct].id], explanation, scaleMin: 1, scaleMax: 5 };
}

function poll(title: string, choices: string[]) {
  return { type: 'poll', title, body: '', imageUrl: null, timeLimitSec: 30, points: 0,
    options: choices.map((text, i) => ({ id: 'opt-' + (i + 1), text })),
    correctAnswer: null, explanation: '', scaleMin: 1, scaleMax: 5 };
}

const BAYOM_TEMPLATES = [
  { id: 'matematica-basica', title: 'Desafio de matemática', description: 'Revise operações e geometria com sua turma.',
    category: 'Matemática', grade: 'Ensino fundamental', theme: 'quadra', competitionMode: 'team',
    slides: [
      question('Quanto é 7 × 8?', ['48', '54', '56', '64'], 2, 'Sete grupos de oito totalizam 56.'),
      question('Quantos lados tem um hexágono?', ['4', '5', '6', '8'], 2, 'Um hexágono possui seis lados.'),
      question('Qual é a metade de 90?', ['35', '40', '45', '50'], 2, '90 dividido por 2 é 45.'),
    ] },
  { id: 'ciencias-natureza', title: 'Explorando a natureza', description: 'Perguntas sobre seres vivos e meio ambiente.',
    category: 'Ciências', grade: 'Ensino fundamental', theme: 'floresta', competitionMode: 'team',
    slides: [
      question('Qual destes animais é um anfíbio?', ['Pato', 'Sapo', 'Gato', 'Tigre'], 1, 'Sapos pertencem à classe dos anfíbios.'),
      question('Qual gás é liberado na fotossíntese?', ['Oxigênio', 'Hélio', 'Metano', 'Hidrogênio'], 0, 'A fotossíntese libera oxigênio.'),
      question('Qual destes recursos é renovável?', ['Carvão mineral', 'Petróleo', 'Energia solar', 'Gás natural'], 2, 'A energia solar é uma fonte renovável.'),
    ] },
  { id: 'portugues-revisao', title: 'Palavras e significados', description: 'Uma revisão rápida de língua portuguesa.',
    category: 'Português', grade: 'Ensino fundamental', theme: 'marfim', competitionMode: 'team',
    slides: [
      question('Qual palavra é um verbo?', ['Casa', 'Correr', 'Azul', 'Ontem'], 1, 'Correr é um verbo.'),
      question('Qual é o plural de animal?', ['Animals', 'Animales', 'Animais', 'Animalês'], 2, 'O plural de animal é animais.'),
    ] },
  { id: 'enquete-turma', title: 'A voz da turma', description: 'Conheça as preferências da turma sem atribuir notas.',
    category: 'Participação', grade: 'Todos os níveis', theme: 'marfim', competitionMode: 'collaborative',
    slides: [
      poll('Como você prefere revisar o conteúdo?', ['Quiz', 'Discussão', 'Leitura', 'Atividades em grupo']),
      poll('Qual atividade você gostaria de experimentar?', ['Desafio em equipes', 'Enquete', 'Nuvem de palavras', 'Apresentação']),
    ] },
];


type Request = IncomingMessage & {body?: unknown; query?: Record<string,string|string[]>};
export default async function gateway(req:Request,res:ServerResponse) {
  const reply=(status:number,body:unknown)=>{
    res.statusCode=status;
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    res.end(JSON.stringify(body));
  };
  try {
  const incoming=new URL(req.url||'/','https://bayom.invalid');
  const parameter=req.query?.__bayom_path;
  const route=typeof parameter==='string'?parameter:incoming.searchParams.get('__bayom_path')||incoming.pathname.replace(/^\/api\//,'');
  if(!/^[a-zA-Z0-9_/-]+$/.test(route)||route.includes('//'))return reply(400,{error:'Rota inválida.'});
  incoming.searchParams.delete('__bayom_path');
  const configured=process.env.BAYOM_BACKEND_URL;
  const supabaseFunction='https://qdfmjyyohmixpgavgmew.supabase.co/functions/v1/bayom-api';
  if(req.method==='GET'){
      if(route==='avatars')return reply(200,{avatars:BAYOM_AVATARS});
      if(route==='plans')return reply(200,{plans:BAYOM_PLANS});
      if(route==='templates')return reply(200,{templates:BAYOM_TEMPLATES});
  }
    const origin=new URL(configured||supabaseFunction);
    if(origin.protocol!=='https:'||origin.username||origin.password)throw new Error('Invalid backend URL');
    const target=configured?new URL('/api/'+route,origin.origin):new URL(supabaseFunction+'/'+route);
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
    // Preserve each Set-Cookie independently, including older fetch runtimes.
    const combined=upstream.headers.get('set-cookie');
    const cookies=typeof upstream.headers.getSetCookie==='function'?upstream.headers.getSetCookie():[];
    const forwarded=cookies.length?cookies:(combined?combined.split(/,(?=\s*[^\s;,=]+=)/).map(v=>v.trim()):[]);
    if(forwarded.length)res.setHeader('Set-Cookie',forwarded);
    res.setHeader('Cache-Control','private, no-store, max-age=0');
    res.setHeader('Vary','Cookie, Authorization');
    res.end(Buffer.from(await upstream.arrayBuffer()));
  }catch(error){console.error('Bayom gateway:',error instanceof Error?error.name:'unknown');if(!res.headersSent)return reply(502,{error:'Não foi possível acessar o backend Bayom.'});res.end();}
}

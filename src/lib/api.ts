let memoryToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;
let authGeneration = 0;
let sessionKnown = false;
let signingOut = false;

export function setInMemoryAuthToken(token: string | null) {
  memoryToken = token;
  sessionKnown = !!token;
  authGeneration++;
}

export function getInMemoryAuthToken(): string | null {
  return memoryToken;
}

export function markSessionRestored() { sessionKnown = true; }

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function send(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  return fetch(path, {...options, headers, credentials: 'include', cache: 'no-store'});
}

export function shouldRefreshSession(path: string, session: boolean) {
  const route = path.split('?')[0];
  if (route === '/api/auth/me') return true;
  if (!session) return false;
  if (['/api/auth/login','/api/auth/register','/api/auth/logout','/api/auth/refresh','/api/auth/forgot-password','/api/auth/reset-password'].includes(route)) return false;
  if (route.startsWith('/api/sessions/lookup/') || route.endsWith('/answers') || (route.endsWith('/public-state') && /[?&]token=/.test(path))) return false;
  return true;
}

async function refreshSession(): Promise<boolean> {
  if (signingOut) return false;
  if (refreshInFlight) return refreshInFlight;
  const generation=authGeneration;
  const renew=async()=>{
    if(signingOut || generation!==authGeneration)return false;
    // Another tab may have already rotated the refresh cookie.
    const probe=await send('/api/auth/me');
    if(probe.ok){sessionKnown=true;memoryToken=null;return true;}
    if(probe.status!==401)throw new ApiError('Não foi possível verificar a sessão.',probe.status);
    const res=await send('/api/auth/refresh',{method:'POST',body:'{}'});
    if(generation!==authGeneration || signingOut)return false;
    if(res.status===401){memoryToken=null;sessionKnown=false;return false;}
    if(!res.ok)throw new ApiError('Não foi possível renovar a sessão. Tente novamente.',res.status);
    const data=await res.json();
    if(generation!==authGeneration || signingOut)return false;
    if(typeof data.token!=='string')throw new ApiError('Sessão inválida.',502);
    memoryToken=data.token;sessionKnown=true;
    return true;
  };
  refreshInFlight=(async()=>{
    try{
      // Serializes rotation across tabs where Web Locks is supported.
      if(typeof navigator!=='undefined' && navigator.locks)return await navigator.locks.request('bayom-auth-refresh',renew);
      return await renew();
    }finally{refreshInFlight=null;}
  })();
  return refreshInFlight;
}

export async function signOutSession(){
  signingOut=true;authGeneration++;
  try{
    if(refreshInFlight)try{await refreshInFlight}catch{}
    const logout=()=>send('/api/auth/logout',{method:'POST',body:'{}'});
    if(typeof navigator!=='undefined' && navigator.locks)await navigator.locks.request('bayom-auth-refresh',logout);
    else await logout();
  }finally{memoryToken=null;sessionKnown=false;signingOut=false;}
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res = await send(path,options);
  if(res.status===401 && !signingOut && shouldRefreshSession(path,sessionKnown) && await refreshSession()){
    res=await send(path,options);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) throw new ApiError(data?.error || 'Não foi possível concluir a solicitação.',res.status);
    return data as T;
  }
  const text = await res.text();
  if (!res.ok) throw new ApiError(text || 'Erro de comunicação com o servidor.', res.status);
  return text as unknown as T;
}

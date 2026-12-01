let memoryToken: string | null = null;

export function setInMemoryAuthToken(token: string | null) {
  memoryToken = token;
}

export function getInMemoryAuthToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      throw new ApiError(
        data?.error || 'Não foi possível concluir a solicitação.',
        res.status,
      );
    }
    return data as T;
  }

  const text = await res.text();
  if (!res.ok) {
    throw new ApiError(text || 'Erro de comunicação com o servidor.', res.status);
  }
  return text as unknown as T;
}

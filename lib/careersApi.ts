// lib/careersApi.ts
// Cliente do portal PÚBLICO de carreiras (/public/careers no backend). Usa fetch simples,
// sem cookies de sessão nem o logout-em-401 do apiClient: estas páginas são abertas a quem
// não tem conta.

import { API_URL } from '@/lib/api';

export class CareersApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'CareersApiError';
  }
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) return body.message.join(' ');
    if (body.message) return body.message;
  } catch {
    /* corpo não-JSON */
  }
  if (res.status === 429)
    return 'Demasiados pedidos. Tente novamente dentro de instantes.';
  return 'Não foi possível concluir o pedido. Tente novamente.';
}

export async function careersFetch<T>(
  path: string,
  init?: { method?: 'GET' | 'POST'; body?: unknown },
): Promise<T> {
  const res = await fetch(`${API_URL}/public/careers${path}`, {
    method: init?.method ?? 'GET',
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    credentials: 'omit',
  });
  if (!res.ok) throw new CareersApiError(res.status, await readError(res));
  return (await res.json()) as T;
}

/** Lê um ficheiro como data URL base64 (o backend valida tipo, tamanho e conteúdo). */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(new Error('Não foi possível ler o ficheiro.'));
    reader.readAsDataURL(file);
  });
}

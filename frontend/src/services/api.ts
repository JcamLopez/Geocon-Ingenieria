import type { PageMeta } from '@geocon/shared';

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request(path: string, method: string, body?: unknown) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    // Con FormData el navegador fija el Content-Type (con su boundary).
    headers:
      body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : undefined,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;

  // Un fallo del proxy o del servidor puede no venir en JSON.
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    throw new ApiError(
      res.status,
      json?.error?.message ?? 'No fue posible conectar con el servidor',
    );
  }
  return json;
}

/** Llama a la API con la cookie de sesión y devuelve `data`. */
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  return (await request(path, method, body))?.data as T;
}

/** Como `api`, para listados paginados: devuelve también `meta`. */
export async function apiPage<T>(path: string): Promise<{ data: T[]; meta: PageMeta }> {
  return request(path, 'GET');
}

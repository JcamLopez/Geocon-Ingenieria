const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Llama a la API con la cookie de sesión y devuelve `data`. */
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;

  // Un fallo del proxy o del servidor puede no venir en JSON.
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    throw new ApiError(
      res.status,
      json?.error?.message ?? 'No fue posible conectar con el servidor',
    );
  }
  return json.data as T;
}

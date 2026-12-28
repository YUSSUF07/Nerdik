// Client HTTP générique : ajoute le token, gère les erreurs et le JSON.

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.2.16:8080/api').replace(/\/$/, '');

/** Pages légales servies par le backend (CGU, confidentialité…) */
export const LEGAL_URL = `${API_URL.replace(/\/api$/, '')}/legal`;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

/** Source d'image pour une photo de profil (adresse relative renvoyée par le backend). */
export function photoSource(path?: string | null) {
  if (!path) return null;
  return {
    uri: `${API_URL}${path}`,
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
  };
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export async function request<T>(method: Method, path: string, body?: unknown, timeoutMs = 15000): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    const why =
      e instanceof Error ? (e.name === 'AbortError' ? 'délai dépassé' : e.message) : String(e);
    console.warn('[api] échec', method, `${API_URL}${path}`, why);
    throw new ApiError(`Impossible de joindre le serveur (${why}). Adresse : ${API_URL}`, 0);
  } finally {
    clearTimeout(timeout);
  }

  const text = await res.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && authToken && onUnauthorized) onUnauthorized();
    const message =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      `Erreur serveur (${res.status})`;
    throw new ApiError(String(message), res.status);
  }

  return data as T;
}

export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return 'Une erreur est survenue.';
}

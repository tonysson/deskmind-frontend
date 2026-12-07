const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

// ⚠️ Temporaire : jeton de dev, remplacé plus tard par un vrai login.
function authHeaders(): Record<string, string> {
  const token = import.meta.env.VITE_DEV_TOKEN;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...init.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(response.status, typeof body.error === "string" ? body.error : `Erreur HTTP ${response.status}`);
  }
  return response;
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(path, signal ? { signal } : {});
  return (await response.json()) as T;
}

// Un POST qui renvoie du JSON (les actions : approuver, refuser…). Le corps est toujours du JSON.
export async function apiPost<T>(path: string, body: unknown = {}): Promise<T> {
  const response = await apiFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await response.json()) as T;
}
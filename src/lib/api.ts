// 8.2c : le backend est vu à la MÊME adresse que le front, sous /api (proxy de vite.config.ts).
// Le navigateur joint donc tout seul le cookie de session : plus aucun jeton dans le front.
const API_URL = "/api";

// Une erreur HTTP, avec tout ce qu'il faut pour bien l'AFFICHER (voir describe-error.ts).
// status 0 = la requête n'a jamais eu de réponse (serveur arrêté, réseau coupé, CORS).
export class ApiError extends Error {
  readonly status: number;
  readonly retryAfterSeconds: number | null; // en-tête Retry-After (429) : QUAND réessayer
  readonly requestId: string | null; // en-tête x-request-id : la référence à donner au support
  constructor(status: number, message: string, details: { retryAfterSeconds?: number | null; requestId?: string | null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfterSeconds = details.retryAfterSeconds ?? null;
    this.requestId = details.requestId ?? null;
  }
}

function retryAfterOf(response: Response): number | null {
  const seconds = Number(response.headers.get("Retry-After"));
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch (error) {
    // Une annulation volontaire (Stop, page quittée) n'est PAS une panne : on la laisse passer telle quelle.
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    // fetch ne lève une exception que si AUCUNE réponse n'est arrivée.
    throw new ApiError(0, "Le serveur est injoignable.");
  }
  if (!response.ok) {
    // 8.2c : la session a pris fin pendant le travail. On RECHARGE sur /login : la mémoire de l'onglet est vidée.
    // Sauf pour /me : c'est la question « suis-je connecté ? », et 401 y est une réponse normale (voir __root.tsx).
    if (response.status === 401 && path !== "/me") window.location.assign("/login?error=expired");
    const body = await response.json().catch(() => ({}));
    throw new ApiError(response.status, typeof body.error === "string" ? body.error : `Erreur HTTP ${response.status}`, {
      retryAfterSeconds: retryAfterOf(response),
      requestId: response.headers.get("x-request-id"),
    });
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

// 5.2b : un envoi de FICHIER (formulaire multipart). On ne pose PAS Content-Type : le navigateur l'écrit
// lui-même avec la « boundary » (le séparateur entre les parties). L'écrire à la main casse l'envoi.
export async function apiPostForm<T>(path: string, form: FormData): Promise<T> {
  const response = await apiFetch(path, { method: "POST", body: form });
  return (await response.json()) as T;
}

// 5.2c : une suppression. Réponse attendue : 204 (aucun corps), donc rien à lire.
export async function apiDelete(path: string): Promise<void> {
  await apiFetch(path, { method: "DELETE" });
}

// 5.9d : poser ou remplacer (PUT). Réponse attendue : 204, donc rien à lire.
export async function apiPut(path: string, body: unknown): Promise<void> {
  await apiFetch(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
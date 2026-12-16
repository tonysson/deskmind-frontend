import { ApiError } from "./api";

// Ce que l'écran doit dire d'une erreur : un titre, une explication, et ce que l'utilisateur peut FAIRE.
export interface ErrorDescription {
  title: string;
  detail: string;
  retryable: boolean; // réessayer a-t-il une chance de marcher ?
  retryAfterSeconds: number | null; // si oui, pas avant…
  requestId: string | null;
}

// UN SEUL endroit traduit les erreurs techniques en phrases : tous les écrans parlent pareil.
export function describeError(error: unknown): ErrorDescription {
  if (!(error instanceof ApiError)) {
    // Une erreur envoyée dans le flux SSE (événement "error"), ou un bug du front.
    const detail = error instanceof Error ? error.message : "Erreur inconnue.";
    return { title: "Quelque chose s'est mal passé", detail, retryable: true, retryAfterSeconds: null, requestId: null };
  }
  const base = { retryAfterSeconds: null, requestId: error.requestId };
  switch (true) {
    case error.status === 0:
      return { ...base, title: "Serveur injoignable", detail: "Vérifie ta connexion, ou que le backend est démarré.", retryable: true };
    case error.status === 401:
      // En production : retour à l'écran de connexion. Ici, le jeton de dev a sans doute expiré (8 h).
      return { ...base, title: "Session expirée", detail: "Reconnecte-toi (en dev : régénère le jeton avec npm run token, puis relance le front).", retryable: false };
    case error.status === 403:
      return { ...base, title: "Action non autorisée", detail: error.message, retryable: false };
    case error.status === 404:
      return { ...base, title: "Introuvable", detail: error.message, retryable: false };
    case error.status === 409:
      return { ...base, title: "Déjà traité", detail: error.message, retryable: false };
    case error.status === 429:
      return { ...base, title: "Trop de demandes", detail: "Tu as atteint la limite de demandes à l'IA pour cette minute.", retryable: true, retryAfterSeconds: error.retryAfterSeconds ?? 30 };
    case error.status === 503:
      return { ...base, title: "Assistant IA indisponible", detail: error.message, retryable: true };
    case error.status >= 500:
      return { ...base, title: "Erreur du serveur", detail: "Le serveur a rencontré un problème. Réessaie dans un instant.", retryable: true };
    default: // 400, 413… : la requête elle-même est mauvaise, réessayer à l'identique ne sert à rien
      return { ...base, title: "Demande refusée", detail: error.message, retryable: false };
  }
}
import type { DocumentFilter, DocumentStatus, KnowledgeDocument, Publication } from "./types";

export const STATUS_LABEL: Record<DocumentStatus, string> = {
  queued: "En file",
  processing: "Indexation…",
  indexed: "Indexé",
  failed: "Échec",
};

export const PUBLICATION_LABEL: Record<Publication, string> = {
  repository: "Dépôt Git",
  pending_review: "À relire",
  published: "Publié",
};

// Ce que la publication change pour le RAG, dit en une phrase (infobulle du badge).
export const PUBLICATION_HINT: Record<Publication, string> = {
  repository: "Vient du dépôt Git, relu en revue de code : utilisé dans les réponses.",
  pending_review: "Importé par le web : PAS utilisé dans les réponses tant qu'un autre admin ne l'a pas publié.",
  published: "Relu et publié par un second admin : utilisé dans les réponses.",
};

export const FILTER_LABEL: Record<DocumentFilter, string> = {
  all: "Tous",
  published: "Publiés",
  repository: "Dépôt Git",
  pending_review: "À relire",
  failed: "En échec",
};

// 5.4b-2 : des montants minuscules (0,0000082 $) : on garde 2 chiffres SIGNIFICATIFS, pas 2 décimales.
const usd = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD", maximumSignificantDigits: 2 });
export const formatUsd = (value: number | null) => (value === null ? "prix inconnu" : usd.format(value));
export const formatDuration = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} s`);

// 5.4b-4 : la taille maximale d'un chunk, la même que MAX_CHARS dans knowledge-ingestion-service.ts (backend).
// Recopiée ici : si tu la changes là-bas, change-la ici aussi.
export const CHUNK_MAX_CHARS = 1200;

// Un chunk très court a peu de sens à lui seul ; un chunk plus long que le maximum vient d'un bloc
// qu'on n'a pas voulu couper (un grand tableau) : son embedding risque de diluer le sens.
export function chunkSize(length: number): { level: "sizeShort" | "sizeOk" | "sizeLong"; hint: string | null } {
  if (length < 200) return { level: "sizeShort", hint: "court : peu de contexte" };
  if (length > CHUNK_MAX_CHARS) return { level: "sizeLong", hint: "au-delà du maximum (bloc non coupé)" };
  return { level: "sizeOk", hint: null };
}

// Pourquoi on ne peut pas (encore) publier : on le DIT au lieu de cacher le bouton sans explication.
// 5.4b : sorti de DocumentActions.tsx, car la liste ET l'explorateur s'en servent.
export function publishHint(doc: KnowledgeDocument): string | null {
  if (doc.publication !== "pending_review" || doc.canPublish) return null;
  if (doc.status !== "indexed") return "Publiable une fois indexé";
  return "Un autre admin doit le publier"; // tu l'as importé toi-même : les 4 yeux
}

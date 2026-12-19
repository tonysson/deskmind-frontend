import type { DocumentFilter, DocumentStatus, Publication } from "./types";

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
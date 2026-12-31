// Le contrat de /knowledge/documents, vu du front (recopié du backend : deux projets séparés).
// 5.5c : + rejected = lu, puis refusé par le garde-fou d'import (rien n'est indexé).
export type DocumentStatus = "queued" | "processing" | "indexed" | "failed" | "rejected";
export type DocumentOrigin = "repository" | "upload";
// repository = vient du dépôt Git (relu en revue de code) ; pending_review = importé, pas encore publié.
export type Publication = "repository" | "pending_review" | "published";

// 5.4b-2 : ce qu'a fait le DERNIER passage du worker (enregistré avec le document).
export interface IndexRun {
  added: number; // chunks nouveaux : embeddings payés
  updated: number; // chunks modifiés : embeddings payés à nouveau
  relabeled?: number; // 5.4b-3 : seule l'étiquette (audience, trust) a changé : vecteur gardé, 0 token
  unchanged: number; // chunks identiques : rien payé
  deleted: number;
  tokens: number;
  costUsd: number | null; // null = prix inconnu pour ce modèle
  durationMs: number;
  embeddingModel: string;
  context?: ContextReport; // 5.7e-2 : absent pour un passage d'avant la 5.7e
}

// 5.7e-2 : les contextes (étiquettes de recherche écrites par le LLM) à ce passage. Recopié du backend.
export interface ContextReport {
  generated: number; // écrits par le LLM : payés
  reused: number; // repris de la base, car ni le document, ni le chunk, ni le prompt n'ont changé : 0 appel
  failed: boolean; // true = le LLM a échoué : chunks indexés SANS contexte (fail open)
  error?: string; // la cause de l'échec
  costUsd: number;
}

// 5.5c : pourquoi le garde-fou a refusé le document (recopié du backend). Deux formes, selon l'étape.
export type PersonalDataKind = "email" | "phone" | "iban" | "card" | "nir" | "api_key" | "password";
export type DocumentRejection =
  | {
      stage: "personal_data"; // règles locales, sur TOUT le document
      reason: string;
      findings: { kind: PersonalDataKind; count: number; examples: string[] }[]; // examples = valeurs MASQUÉES
    }
  | {
      stage: "classification"; // le LLM, sur le début du document
      reason: string; // notre phrase, décidée par le code
      kind: string; // la nature du document selon le LLM
      modelReason: string; // la justification du LLM, telle quelle
      supportDocument: boolean;
      aboutPerson: boolean;
      suspiciousInstructions: boolean;
      model: string;
    };

// 5.5d : la lecture complète par le LLM, en mode signalement (recopié du backend). Elle ne refuse jamais.
export interface ReviewFlag {
  chunkId: string; // « factura/test/guide#8 »
  reason: string; // ce qu'on apprend sur la personne, sans son nom
}
export interface DocumentReview {
  status: "done" | "failed"; // failed = la relecture n'a pas pu se faire
  flags: ReviewFlag[];
  windows: number; // nombre d'appels au LLM
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  costUsd: number | null;
}

export interface KnowledgeDocument {
  id: string; // « factura/plans-et-tarifs »
  tenantId: string;
  filename: string;
  contentType: string;
  status: DocumentStatus;
  error: string | null; // message pour l'admin quand status = failed (ou rejected : la raison du refus)
  chunkCount: number | null;
  uploadedBy: string;
  uploadedByEmail: string | null; // null = la personne n'a plus accès, ou document du dépôt Git
  origin: DocumentOrigin;
  publishedBy: string | null;
  publishedByEmail: string | null;
  publishedAt: string | null;
  updatedAt: string;
  indexedAt: string | null;
  publication: Publication;
  canPublish: boolean; // calculé par le SERVEUR pour l'utilisateur du jeton (4 yeux) : affichage seulement
  indexReport: IndexRun | null; // 5.4b-2 : null tant que le worker n'est jamais passé
  embeddingTokensTotal: number; // 5.4b-2 : cumul de tous les passages depuis l'import
  embeddingCostUsdTotal: number;
  rejection: DocumentRejection | null; // 5.5c : rempli seulement quand status = rejected
  review: DocumentReview | null; // 5.5d : null = pas relu en entier (document du dépôt, ou pas encore traité)
}

// 5.2d / 5.2e : les filtres de la liste (appliqués par le SERVEUR) et la forme d'une page.
export const DOCUMENT_FILTERS = ["all", "published", "repository", "pending_review", "failed"] as const;
export type DocumentFilter = (typeof DOCUMENT_FILTERS)[number];

export interface DocumentCounts {
  total: number;
  inProgress: number;
  failed: number;
  pendingReview: number;
}

export interface DocumentPage {
  items: KnowledgeDocument[];
  nextCursor: string | null; // à renvoyer TEL QUEL (after=) pour la page suivante ; null = dernière page
  prevCursor: string | null; // à renvoyer TEL QUEL (before=) pour la page précédente ; null = première page
  total: number; // documents qui correspondent au filtre + recherche
  offset: number; // documents AVANT cette page
  counts: DocumentCounts; // sur tout le tenant, pas sur la page
}

// Un document « en cours » : le worker n'a pas encore fini avec lui.
export function isInProgress(doc: KnowledgeDocument): boolean {
  return doc.status === "queued" || doc.status === "processing";
}

// La réponse de POST /knowledge/documents.
export interface SubmitResult {
  document: KnowledgeDocument;
  queued: boolean; // false = le même fichier (même empreinte) était déjà là : rien à réindexer
}

// 5.3c-2 : qui peut lire un document importé (choisi par l'admin pour un PDF).
export type Audience = "public" | "internal";

// 5.4a / 5.4b : un chunk vu par l'explorateur. Exactement le texte que le modèle lira, une fois publié.
export interface ChunkView {
  id: string; // « factura/pdf/grille-tarifaire-2026#2 »
  position: number; // sa place dans le document : 0, 1, 2…
  section: string; // le chemin des titres : « Grille tarifaire Factura 2026 > 2. Options »
  text: string; // du Markdown (tableaux compris)
  audience: Audience;
  trust: "trusted" | "untrusted";
  context: string | null; // 5.7e-2 : l'étiquette de recherche écrite par le LLM ; null = pas (encore) de contexte
}

export interface ChunkPage {
  items: ChunkView[];
  nextCursor: string | null; // null = dernier chunk atteint
  total: number;
}
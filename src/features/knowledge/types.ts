// Le contrat de /knowledge/documents, vu du front (recopié du backend : deux projets séparés).
export type DocumentStatus = "queued" | "processing" | "indexed" | "failed";
export type DocumentOrigin = "repository" | "upload";
// repository = vient du dépôt Git (relu en revue de code) ; pending_review = importé, pas encore publié.
export type Publication = "repository" | "pending_review" | "published";

export interface KnowledgeDocument {
  id: string; // « factura/plans-et-tarifs »
  tenantId: string;
  filename: string;
  contentType: string;
  status: DocumentStatus;
  error: string | null; // message pour l'admin quand status = failed
  chunkCount: number | null;
  uploadedBy: string;
  origin: DocumentOrigin;
  publishedBy: string | null;
  publishedAt: string | null;
  updatedAt: string;
  indexedAt: string | null;
  publication: Publication;
  canPublish: boolean; // calculé par le SERVEUR pour l'utilisateur du jeton (4 yeux) : affichage seulement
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
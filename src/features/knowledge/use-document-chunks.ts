import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";
import { isInProgress, type ChunkPage, type KnowledgeDocument } from "./types";
import { POLL_WHILE_INDEXING_MS } from "./use-documents";

// 5.4b : les données de l'explorateur de chunks.

// 20 chunks par « Charger plus » (le serveur accepte 1 à 50).
const CHUNKS_PAGE_SIZE = 20;

// L'id contient des « / » : %2F dans l'URL (même règle que use-document-actions.ts).
const documentPath = (id: string) => `/knowledge/documents/${encodeURIComponent(id)}`;

// Les clés commencent par "knowledge-documents" : invalider documentKeys.all (après Publier, Supprimer…)
// rafraîchit AUSSI la fiche et les chunks ouverts dans l'explorateur.
export const documentDetailKeys = {
  detail: (id: string) => ["knowledge-documents", "detail", id] as const,
  // indexedAt fait partie de la clé : quand le worker réindexe le document (après une publication),
  // la date change, donc la clé change, donc les chunks sont relus. Pas d'useEffect à écrire.
  chunks: (id: string, indexedAt: string | null) => ["knowledge-documents", "chunks", id, indexedAt] as const,
};

// La fiche du document. Tant que le worker travaille dessus, on la relit toutes les 2 s (comme la liste).
export const documentQuery = (id: string) =>
  queryOptions({
    queryKey: documentDetailKeys.detail(id),
    queryFn: ({ signal }) => apiGet<KnowledgeDocument>(documentPath(id), signal),
    refetchInterval: (query) => (query.state.data && isInProgress(query.state.data) ? POLL_WHILE_INDEXING_MS : false),
  });

// Les chunks, page après page (« Charger plus »), comme les tickets en 5.2d-3.
export const documentChunksQuery = (doc: KnowledgeDocument) =>
  infiniteQueryOptions({
    queryKey: documentDetailKeys.chunks(doc.id, doc.indexedAt),
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: String(CHUNKS_PAGE_SIZE) });
      if (pageParam) params.set("after", pageParam);
      return apiGet<ChunkPage>(`${documentPath(doc.id)}/chunks?${params.toString()}`, signal);
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    placeholderData: keepPreviousData
  });
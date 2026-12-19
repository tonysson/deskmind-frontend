import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";
import type { KnowledgeSearch } from "./knowledge-search";
import type { DocumentPage } from "./types";

export const PAGE_SIZE = 10;

export const documentKeys = {
  all: ["knowledge-documents"] as const, // invalider ça = toutes les pages, quel que soit le filtre
  page: (search: KnowledgeSearch) => ["knowledge-documents", search] as const,
};

// Le « statut en direct » : tant qu'au moins un document du tenant est en file ou en cours, on relit
// toutes les 2 s. Dès que tout est fini : plus aucun appel. (Pourquoi pas du SSE ? Voir la fiche.)
export const POLL_WHILE_INDEXING_MS = 2_000;

// 5.2e : UNE page à la fois (Précédent / Suivant), décrite entièrement par l'URL.
export const documentsQuery = (search: KnowledgeSearch) =>
  queryOptions({
    queryKey: documentKeys.page(search),
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), filter: search.filter });
      if (search.q.trim()) params.set("q", search.q.trim());
      if (search.after) params.set("after", search.after);
      else if (search.before) params.set("before", search.before);
      return apiGet<DocumentPage>(`/knowledge/documents?${params}`, signal);
    },
    // Changer de page ou de filtre garde l'ANCIENNE page affichée pendant le chargement de la nouvelle :
    // pas de tableau qui disparaît et réapparaît (pas de « flash »).
    placeholderData: keepPreviousData,
    // Les compteurs couvrent TOUT le tenant : un document en cours sur une autre page relance aussi le polling.
    refetchInterval: (query) => ((query.state.data?.counts.inProgress ?? 0) > 0 ? POLL_WHILE_INDEXING_MS : false),
  });

export function useDocuments(search: KnowledgeSearch) {
  return useQuery(documentsQuery(search));
}
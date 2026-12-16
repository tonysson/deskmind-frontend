import { queryOptions } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";

// Le contrat de GET /knowledge/chunks/:chunkId (recopié du backend : deux projets séparés).
export interface KnowledgeSource {
  id: string;
  title: string;
  section: string;
  audience: "public" | "internal";
  text: string;
}

// L'extrait d'une source citée. Une documentation change rarement : 5 min de fraîcheur, aucun rappel inutile
// quand on rouvre la même source (deux renvois vers le même passage = un seul appel).
export const sourceQuery = (chunkId: string) =>
  queryOptions({
    queryKey: ["knowledge", "chunk", chunkId] as const,
    queryFn: ({ signal }) => apiGet<KnowledgeSource>(`/knowledge/chunks/${encodeURIComponent(chunkId)}`, signal),
    staleTime: 5 * 60_000,
  });
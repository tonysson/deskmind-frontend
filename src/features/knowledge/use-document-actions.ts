import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiPost } from "../../lib/api";
import type { KnowledgeDocument } from "./types";
import { documentKeys } from "./use-documents";

// L'id contient un « / » (factura/guide-avoirs) : encodeURIComponent le transforme en %2F,
// sinon Express verrait deux segments et répondrait 404 (ton piège de la 5.1d-2 avec $ID).
const documentPath = (id: string) => `/knowledge/documents/${encodeURIComponent(id)}`;

// Publier : un AUTRE admin rend le document fiable (4 yeux). Le serveur le remet en file pour
// le réindexer avec trust = trusted : la liste repasse donc « En file », et le polling reprend.
export function usePublishDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPost<KnowledgeDocument>(`${documentPath(id)}/publish`),
    // Succès OU erreur (409 : quelqu'un a publié ou réimporté entre-temps) : la liste est périmée.
    onSettled: () => queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

// Supprimer : le document ET ses chunks (ON DELETE CASCADE en base). Il disparaît des réponses tout de suite.
export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(documentPath(id)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });
}
import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../../lib/api";
import type { Approval, ApprovalFilter, ApprovalPage } from "./types";

// 5.2d-2 : 10 demandes par page. Une constante (et non un paramètre) : la page 1 de la file et le compteur
// de l'onglet font ainsi EXACTEMENT la même requête (même clé de cache) → un seul appel réseau.
export const APPROVALS_PAGE_SIZE = 10;

export const approvalKeys = {
  all: ["approvals"] as const,
  list: (filter: ApprovalFilter) => ["approvals", filter] as const,
};

function toQueryString(filter: ApprovalFilter): string {
  const params = new URLSearchParams({ limit: String(APPROVALS_PAGE_SIZE) });
  if (filter.status) params.set("status", filter.status);
  if (filter.ticketId) params.set("ticketId", filter.ticketId);
  if (filter.after) params.set("after", filter.after);
  if (filter.before) params.set("before", filter.before);
  return `?${params.toString()}`;
}

// queryOptions : la même définition sert au loader de la route (préchargement) et au composant.
export const approvalsQuery = (filter: ApprovalFilter) =>
  queryOptions({
    queryKey: approvalKeys.list(filter),
    queryFn: ({ signal }) => apiGet<ApprovalPage>(`/approvals${toQueryString(filter)}`, signal),
    // Pendant le chargement de la page suivante, on garde l'ancienne à l'écran (pas de « Chargement… » qui clignote).
    placeholderData: keepPreviousData,
    // La file d'un team lead change sans qu'il agisse (un agent crée une demande) : on la relit toutes les 30 s.
    // Plus tard : une notification poussée par le serveur (SSE) au lieu de ce « polling ».
    refetchInterval: filter.status === "pending" ? 30_000 : false,
  });

export function useApprovals(filter: ApprovalFilter) {
  return useQuery(approvalsQuery(filter));
}

// Une ACTION (approuver, refuser) : c'est une mutation, pas une requête.
// onDecided : la décision est enregistrée, mais les listes pas encore relues. S'il rend une promesse, on l'attend :
// c'est le temps laissé à la carte pour montrer sa décision et sortir de la file.
export function useDecideApproval(onDecided: (action: "approve" | "reject") => void | Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: "approve" | "reject"; note?: string }) =>
      apiPost<Approval>(`/approvals/${encodeURIComponent(id)}/${action}`, note ? { note } : {}),
    onSuccess: (_approval, { action }) => onDecided(action),
    // Après une décision (ou un 409 : quelqu'un a tranché avant nous), TOUTES les listes de demandes sont
    // périmées : la file du team lead, l'encart du ticket, le compteur de l'onglet. On les invalide d'un coup.
    onSettled: () => queryClient.invalidateQueries({ queryKey: approvalKeys.all }),
  });
}
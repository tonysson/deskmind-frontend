import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../../lib/api";
import type { Approval, ApprovalFilter } from "./types";

export const approvalKeys = {
  all: ["approvals"] as const,
  list: (filter: ApprovalFilter) => ["approvals", filter] as const,
};

function toQueryString(filter: ApprovalFilter): string {
  const params = new URLSearchParams();
  if (filter.status) params.set("status", filter.status);
  if (filter.ticketId) params.set("ticketId", filter.ticketId);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

// queryOptions : la même définition sert au loader de la route (préchargement) et au composant.
export const approvalsQuery = (filter: ApprovalFilter) =>
  queryOptions({
    queryKey: approvalKeys.list(filter),
    queryFn: ({ signal }) => apiGet<Approval[]>(`/approvals${toQueryString(filter)}`, signal),
    // La file d'un team lead change sans qu'il agisse (un agent crée une demande) : on la relit toutes les 30 s.
    // Plus tard : une notification poussée par le serveur (SSE) au lieu de ce « polling ».
    refetchInterval: filter.status === "pending" ? 30_000 : false,
  });

export function useApprovals(filter: ApprovalFilter) {
  return useQuery(approvalsQuery(filter));
}

// Une ACTION (approuver, refuser) : c'est une mutation, pas une requête.
export function useDecideApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: "approve" | "reject"; note?: string }) =>
      apiPost<Approval>(`/approvals/${encodeURIComponent(id)}/${action}`, note ? { note } : {}),
    // Après une décision (ou un 409 : quelqu'un a tranché avant nous), TOUTES les listes de demandes sont
    // périmées : la file du team lead, l'encart du ticket, le compteur de l'onglet. On les invalide d'un coup.
    onSettled: () => queryClient.invalidateQueries({ queryKey: approvalKeys.all }),
  });
}
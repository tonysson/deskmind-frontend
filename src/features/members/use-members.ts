import { infiniteQueryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost } from "../../lib/api";
import type { InviteInput, MemberRole } from "./invite-schema";

// 8.5g : le contrat de /operator/tenants/:tenantId/members (recopié du backend).
export interface Member {
  id: string;
  email: string;
  role: MemberRole;
  connected: boolean; // s'est déjà connecté au moins une fois
  invitedAt: string;
}

interface MemberPage {
  tenantName: string;
  items: Member[]; // les dernières invitées d'abord
  nextCursor: string | null;
  total: number;
}

const membersPath = (tenantId: string) => `/operator/tenants/${encodeURIComponent(tenantId)}/members`;
const membersKey = (tenantId: string) => ["operator", "members", tenantId] as const;

export const membersQuery = (tenantId: string) =>
  infiniteQueryOptions({
    queryKey: membersKey(tenantId),
    queryFn: ({ pageParam, signal }) =>
      apiGet<MemberPage>(`${membersPath(tenantId)}${pageParam ? `?${new URLSearchParams({ after: pageParam })}` : ""}`, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

export function useInviteMember(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (person: InviteInput) => apiPost<Member>(membersPath(tenantId), person),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: membersKey(tenantId) }),
  });
}

// onRemoved : c'est fait, mais la liste pas encore relue. On attend sa promesse : la ligne a le temps de sortir.
export function useRemoveMember(tenantId: string, onRemoved: () => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) => apiDelete(`${membersPath(tenantId)}/${encodeURIComponent(memberId)}`),
    onSuccess: onRemoved,
    // Succès OU erreur (404 : déjà retirée par un collègue) : la liste est périmée.
    onSettled: () => queryClient.invalidateQueries({ queryKey: membersKey(tenantId) }),
  });
}
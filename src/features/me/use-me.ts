import { queryOptions, useQuery } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";

// Le contrat de GET /me (recopié du backend).
export interface Me {
  userId: string;
  tenantId: string;
  role: "agent" | "team_lead" | "head_of_support" | "admin";
  permissions: { manageKnowledge: boolean; viewAiUsage: boolean }; // 7.6 : viewAiUsage
}

// Le jeton ne change pas pendant la session : la réponse ne périme jamais (staleTime Infinity).
// Avec un vrai login (plus tard), on invalidera cette clé à la connexion / déconnexion.
export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: ({ signal }) => apiGet<Me>("/me", signal),
  staleTime: Infinity,
});

export function useMe() {
  return useQuery(meQuery);
}
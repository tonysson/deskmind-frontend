import { queryOptions, useQuery } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";

// Le contrat de GET /me (recopié du backend).
export interface Me {
  userId: string;
  tenantId: string;
  tenantName: string; // 8.3a : le nom à afficher ; tenantId reste pour le code
  role: "agent" | "team_lead" | "head_of_support" | "admin" | "operator";
  permissions: { manageKnowledge: boolean; viewAiUsage: boolean; viewAgentQuality: boolean; viewTenants: boolean }; // 8.3b : viewTenants ; 9.5c : viewAgentQuality
}

// La réponse ne change pas pendant la session : elle ne périme jamais (staleTime Infinity).
// 8.2c : se connecter ou se déconnecter recharge la page, donc vide ce cache : rien à invalider.
export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: ({ signal }) => apiGet<Me>("/me", signal),
  staleTime: Infinity,
});

export function useMe() {
  return useQuery(meQuery);
}
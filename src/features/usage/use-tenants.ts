import { queryOptions } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";

// 8.3b : le contrat de GET /operator/tenants (recopié du backend).
export interface TenantsOverview {
  month: string; // « 2026-12 »
  tenants: TenantSpending[]; // la plus grosse dépense d'abord
}

export interface TenantSpending {
  tenantId: string;
  name: string;
  spentUsd: number;
  budgetUsd: number; // au-delà : une alerte
  limitUsd: number; // au-delà : l'IA est coupée
}

export const tenantsQuery = queryOptions({
  queryKey: ["operator", "tenants"],
  queryFn: ({ signal }) => apiGet<TenantsOverview>("/operator/tenants", signal),
  staleTime: 0, // les dépenses bougent en continu : on relit à chaque ouverture de la page
});
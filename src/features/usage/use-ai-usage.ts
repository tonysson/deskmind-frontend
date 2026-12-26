import { queryOptions } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";

export type AiService = "llm" | "rerank";

// 7.6 : le contrat de GET /ai-usage (recopié du backend).
export interface MonthlyAiUsage {
  month: string; // « 2026-12 »
  spentUsd: number;
  budgetUsd: number; // au-delà : une alerte
  limitUsd: number; // au-delà : l'IA est coupée
  services: { service: AiService; calls: number; costUsd: number }[];
  days: DailyCost[]; // seulement les jours avec une dépense
}

export interface DailyCost {
  day: string; // « 2026-12-26 »
  costUsd: number;
  byService: Partial<Record<AiService, number>>; // 7.6b : pour empiler les services dans le graphique
}

export const aiUsageQuery = queryOptions({
  queryKey: ["ai-usage"],
  queryFn: ({ signal }) => apiGet<MonthlyAiUsage>("/ai-usage", signal),
  staleTime: 0, // chaque question change le total : on relit à chaque ouverture de la page
});
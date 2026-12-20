import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiPost } from "../../lib/api";

// 5.4c-2 : la réponse de POST /knowledge/search-sandbox (voir search-sandbox-service.ts côté backend).
export type SandboxMode = "pgkeyword" | "pgvector" | "hybrid";
export type SandboxScope = "all" | "public";

export interface SandboxHit {
  rank: number;
  id: string;
  documentId: string;
  title: string;
  section: string;
  excerpt: string;
  score: number;
}

export interface SandboxModeResult {
  mode: SandboxMode;
  durationMs: number;
  hits: SandboxHit[];
}

export interface SandboxComparison {
  embeddingModel: string;
  embeddingMs: number;
  results: SandboxModeResult[];
}

// Même limite que le backend (search-sandbox-controller.ts), recopiée : le front aide, le backend protège.
export const SANDBOX_QUERY_MAX = 500;

// Ce que chaque colonne mesure, dit en mots. L'ordre suit le raisonnement : les mots, le sens, puis la fusion.
export const MODE_INFO: Record<SandboxMode, { label: string; hint: string }> = {
  pgkeyword: { label: "Mots", hint: "plein texte PostgreSQL · score ts_rank" },
  pgvector: { label: "Sens", hint: "embeddings, cosinus · score de similarité" },
  hybrid: { label: "Hybride", hint: "fusion RRF des deux · le moteur de /ask" },
};

// 5.4c-2 (retour de Teyi) : la question et le mode vivent dans l'URL : /knowledge/sandbox?q=…&scope=public.
// Aller voir un document puis revenir (ou F5, ou Précédent) retrouve la même recherche.
// Nuance : l'APPEL à l'API reste un POST (la question n'est pas dans les logs du serveur), mais elle
// reste dans l'historique du navigateur. OK pour des questions de test d'un admin ; pas pour /ask,
// où un agent colle des messages de clients.
export const sandboxSearchSchema = z.object({
  q: z.string().max(SANDBOX_QUERY_MAX).default("").catch(""),
  scope: z.enum(["all", "public"]).default("all").catch("all"),
});

export type SandboxSearch = z.infer<typeof sandboxSearchSchema>;

// Une QUERY dont la clé est (mode, question) : au retour sur la page, le résultat vient du CACHE,
// on ne repaie pas l'embedding. staleTime Infinity : un résultat ne « périme » jamais tout seul ;
// pas de relance au retour sur l'onglet. gcTime 30 min : passé ce délai sans affichage, le cache est vidé.
export function sandboxQuery({ q, scope }: SandboxSearch) {
  return queryOptions({
    queryKey: ["search-sandbox", scope, q],
    queryFn: () => apiPost<SandboxComparison>("/knowledge/search-sandbox", { query: q, scope }),
    enabled: q.trim().length > 0,
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false, // chaque essai coûte un embedding : on laisse l'admin relancer
  });
}

// Pour chaque chunk : son rang dans CHAQUE colonne où il apparaît. C'est ce qui montre ce que la fusion a gardé.
export function ranksById(results: SandboxModeResult[]): Map<string, Partial<Record<SandboxMode, number>>> {
  const ranks = new Map<string, Partial<Record<SandboxMode, number>>>();
  for (const { mode, hits } of results) {
    for (const hit of hits) ranks.set(hit.id, { ...ranks.get(hit.id), [mode]: hit.rank });
  }
  return ranks;
}
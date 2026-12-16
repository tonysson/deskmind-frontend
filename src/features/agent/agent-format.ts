import type { ToolStep } from "./types";

// Fonctions PURES de mise en forme du panneau de l'agent : faciles à relire, sans React.

export interface TurnGroup {
  turn: number;
  steps: ToolStep[];
}

// Regroupe les appels d'outils par tour de la boucle. Plusieurs outils dans un même tour
// = le modèle les a demandés ENSEMBLE, et le backend les a exécutés en parallèle.
export function groupByTurn(steps: ToolStep[]): TurnGroup[] {
  const groups: TurnGroup[] = [];
  for (const step of steps) {
    const last = groups.at(-1);
    if (last?.turn === step.turn) last.steps.push(step);
    else groups.push({ turn: step.turn, steps: [step] });
  }
  return groups;
}

// 42 → « 42 ms », 1234 → « 1,2 s » : l'humain lit des secondes au-delà d'une seconde.
const seconds = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export function formatDuration(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${seconds.format(ms / 1000)} s`;
}

export interface AgentAnswerParts {
  analysis: string | null; // pour l'agent du support
  draft: string | null; // pour le client, à relire avant envoi
}

// Le prompt du backend impose deux parties : « Analyse : … » puis « Brouillon pour le client : … ».
// Le modèle peut les mettre en gras (**Analyse :**) : on tolère les * et les espaces autour.
// Si le format n'est pas respecté, on ne devine pas : draft = null, et l'écran montre la réponse entière.
const DRAFT_LABEL = /\**\s*brouillon pour le client\s*:?\s*\**\s*:?/i;
const ANALYSIS_LABEL = /^\s*\**\s*analyse\s*:?\s*\**\s*:?\s*/i;

export function splitAgentAnswer(answer: string): AgentAnswerParts {
  const match = DRAFT_LABEL.exec(answer);
  if (!match) {
    // Pas (encore) de brouillon. Pendant le streaming, l'analyse arrive en premier : on la reconnaît déjà.
    const analysis = ANALYSIS_LABEL.test(answer) ? answer.replace(ANALYSIS_LABEL, "").trim() : "";
    return { analysis: analysis || null, draft: null };
  }
  const analysis = answer.slice(0, match.index).replace(ANALYSIS_LABEL, "").trim();
  const draft = answer.slice(match.index + match[0].length).trim();
  return { analysis: analysis || null, draft: draft || null };
}

// « 43 mots » : un ordre de grandeur pour l'agent du support (un brouillon trop long se relit mal).
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// Une erreur d'outil arrive en JSON : {"error":"no_customer_on_ticket", …} (voir tool-registry.ts côté backend).
// On en tire le CODE, pour l'afficher sans déplier l'étape. Si ce n'est pas ce format, rien.
export function toolErrorCode(output: string | undefined): string | null {
  if (!output) return null;
  try {
    const parsed: unknown = JSON.parse(output);
    if (parsed && typeof parsed === "object" && "error" in parsed && typeof parsed.error === "string") return parsed.error;
  } catch {
    // pas du JSON : on n'invente rien
  }
  return null;
}

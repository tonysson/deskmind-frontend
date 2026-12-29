import type { AgentStopReason } from "./types";

// Des libellés pour l'humain : l'agent du support ne lit pas les noms de fonctions.
export const TOOL_LABEL: Record<string, string> = {
  getCustomerAccount: "Compte client (CRM)",
  getInvoices: "Factures",
  searchKnowledge: "Recherche documentation",
  searchResolvedTickets: "Tickets déjà résolus",
  computeRefund: "Calcul du remboursement (CGV)",
  proposeRefund: "Demande de remboursement (à valider)",
  getRefundRequests: "Demandes de remboursement existantes",
};

// Quand la boucle n'aboutit pas, on dit POURQUOI, et on ne montre aucune réponse partielle.
export const STOP_MESSAGE: Record<Exclude<AgentStopReason, "answered">, string> = {
  max_turns: "L'assistant n'a pas conclu dans le nombre d'étapes autorisé.",
  budget_exceeded: "Le budget de ce ticket est épuisé.",
  truncated: "La réponse a été coupée.",
  llm_stopped: "L'assistant s'est arrêté sans répondre.",
};

export function statusText(phase: string | undefined, turn: number | undefined): string {
  if (phase === "tools") return "Consultation des outils…";
  if (phase === "writing") return "L'assistant écrit…";
  if (phase === "reviewing") return "Relecture de la réponse…"; // 9.4a-3
  if (turn) return `L'assistant réfléchit (tour ${turn})…`;
  return "Connexion…";
}
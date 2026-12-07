import type { ApprovalLevel, ApprovalStatus } from "./types";

const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

// Les montants arrivent en CENTIMES (entiers, comme en base) : on ne les convertit qu'à l'affichage.
export function formatCents(cents: number): string {
  return euros.format(cents / 100);
}

export const LEVEL_LABEL: Record<ApprovalLevel, string> = {
  agent: "Agent support",
  team_lead: "Team lead",
  head_of_support: "Head of support",
};

export const STATUS_LABEL: Record<ApprovalStatus, string> = {
  pending: "En attente",
  approved: "Approuvée",
  rejected: "Refusée",
};
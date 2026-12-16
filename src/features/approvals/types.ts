// Le contrat de /approvals, vu du front (recopié du backend : deux projets séparés).
export type ApprovalLevel = "agent" | "team_lead" | "head_of_support";
// La liste des statuts est une VALEUR (as const) : zod en a besoin pour valider l'URL (approvals-search.ts).
// Le type en est déduit : une seule source de vérité.
export const APPROVAL_STATUSES = ["pending", "approved", "rejected"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export interface Approval {
  id: string;
  ticketId: string;
  customerId: string;
  kind: "refund";
  invoiceId: string;
  reason: "double_charge" | "wrong_price" | "annual_prorata";
  amountHtCents: number;
  vatCents: number;
  amountTtcCents: number;
  rule: string;
  explanation: string;
  requiredLevel: ApprovalLevel;
  status: ApprovalStatus;
  requestedBy: string;
  requestedAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  canDecide: boolean; // calculé par le SERVEUR pour l'utilisateur du jeton : sert à l'affichage seulement
}

export type ApprovalFilter = { status?: ApprovalStatus; ticketId?: string };
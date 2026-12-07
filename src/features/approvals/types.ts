// Le contrat de /approvals, vu du front (recopié du backend : deux projets séparés).
export type ApprovalLevel = "agent" | "team_lead" | "head_of_support";
export type ApprovalStatus = "pending" | "approved" | "rejected";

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
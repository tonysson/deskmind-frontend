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
  requestedByEmail: string | null; // null = la personne n'a plus accès
  requestedAt: string;
  decidedBy: string | null;
  decidedByEmail: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  canDecide: boolean; // calculé par le SERVEUR pour l'utilisateur du jeton : sert à l'affichage seulement
}

// 5.2d-2 : la liste est paginée. after / before = le curseur (opaque) de la page voulue.
export type ApprovalFilter = { status?: ApprovalStatus; ticketId?: string; after?: string; before?: string };

// La réponse de GET /approvals : une page + sa position + le compteur de l'onglet (sur TOUT le tenant).
export interface ApprovalPage {
  items: Approval[];
  nextCursor: string | null;
  prevCursor: string | null;
  total: number;
  offset: number;
  counts: { toDecide: number };
}
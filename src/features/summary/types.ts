// Les événements envoyés par POST /tickets/:id/summary/stream (le contrat du backend).
export type SummaryStreamEvent =
  | { type: "status"; status: "thinking" | "writing" }
  | { type: "text_delta"; text: string }
  | { type: "done"; ticketId: string; model: string }
  | { type: "error"; message: string };

// Ce que l'écran affiche, reconstruit événement après événement.
export interface SummaryView {
  phase: "waiting" | "thinking" | "writing" | "done";
  text: string;
  model: string | null;
}
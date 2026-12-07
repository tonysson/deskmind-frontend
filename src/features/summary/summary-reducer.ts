import type { SummaryStreamEvent, SummaryView } from "./types";

export const initialSummary: SummaryView = { phase: "waiting", text: "", model: null };

// Fonction PURE : (état actuel, événement) → nouvel état. Facile à tester, aucune magie.
export function summaryReducer(view: SummaryView, event: SummaryStreamEvent): SummaryView {
  switch (event.type) {
    case "status":
      return { ...view, phase: event.status };
    case "text_delta":
      return { ...view, phase: "writing", text: view.text + event.text };
    case "done":
      return { ...view, phase: "done", model: event.model };
    case "error":
      return view; // jamais atteint : streamSummary transforme "error" en exception
  }
}
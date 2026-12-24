import type { AskStreamEvent, AskView } from "./types";

export const initialAnswer: AskView = { phase: "waiting", text: "", answered: null, citations: [], model: null };

// Fonction PURE : (état, événement) → nouvel état.
export function askReducer(view: AskView, event: AskStreamEvent): AskView {
  switch (event.type) {
    case "status":
      return { ...view, phase: event.status };
    case "text_delta":
      return { ...view, phase: "writing", text: view.text + event.text };
    case "done":
      // Le done FAIT FOI : on REMPLACE le texte reçu morceau par morceau par le texte final vérifié.
      return {
        phase: "done",
        text: event.answer,
        answered: event.answered,
        citations: event.citations,
        model: event.model,
        exchangeId: event.exchangeId,
        conversationId: event.conversationId,
        understoodAs: event.understoodAs,
      };
    case "error":
      return view; // jamais atteint : streamAnswer transforme "error" en exception
  }
}
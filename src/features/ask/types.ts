// Le contrat de POST /ask (copie des types du backend : le front et le backend sont deux projets séparés).
export type AskScope = "all" | "public";

export interface Citation {
  chunkId: string;
  documentId: string;
  title: string;
  section: string;
}

export type AskStreamEvent =
  | { type: "status"; status: "searching" | "thinking" | "writing" }
  | { type: "text_delta"; text: string }
  | {
      type: "done";
      answered: boolean;
      answer: string;
      citations: Citation[];
      model: string | null;
      exchangeId?: string; // 5.9d : la réponse à noter. Absent dans le même cas que conversationId
      conversationId?: string; // absent si l'historique était en panne : la réponse est là, mais pas rangée
      understoodAs?: string; // 5.9b : la question complétée avec la conversation (absent si rien n'a changé)
    }
  | { type: "error"; message: string };

// Une question posée par l'utilisateur (l'historique de l'écran).
export interface AskRequest {
  id: string;
  question: string;
  scope: AskScope;
  conversationId?: string; // 5.9b : la conversation à continuer. Absent = une nouvelle commence
}

// Ce que l'écran affiche pour une réponse, reconstruit événement après événement.
export interface AskView {
  phase: "waiting" | "searching" | "thinking" | "writing" | "done";
  text: string;
  answered: boolean | null; // null tant que le done n'est pas arrivé
  citations: Citation[];
  model: string | null;
  exchangeId?: string;
  conversationId?: string;
  understoodAs?: string;
}

// 5.9d : l'avis sur une réponse (le contrat du backend).
export type FeedbackReason = "incorrect" | "incomplete" | "off_topic" | "outdated";
export interface Feedback {
  rating: "up" | "down";
  reason: FeedbackReason | null;
  comment: string | null;
}
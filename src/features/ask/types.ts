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
  | { type: "done"; answered: boolean; answer: string; citations: Citation[]; model: string | null }
  | { type: "error"; message: string };

// Une question posée par l'utilisateur (l'historique de l'écran).
export interface AskRequest {
  id: string;
  question: string;
  scope: AskScope;
}

// Ce que l'écran affiche pour une réponse, reconstruit événement après événement.
export interface AskView {
  phase: "waiting" | "searching" | "thinking" | "writing" | "done";
  text: string;
  answered: boolean | null; // null tant que le done n'est pas arrivé
  citations: Citation[];
  model: string | null;
}
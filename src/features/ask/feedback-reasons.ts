import type { FeedbackReason } from "./types";

// 5.9d-4 : sorti d'AnswerFeedback.tsx. Deux lecteurs pour une même raison :
//  - label : ce que l'utilisateur choisit sous la réponse ;
//  - lookAt : par où l'admin commence, quand il relit.
export const FEEDBACK_REASONS: Record<FeedbackReason, { label: string; lookAt: string }> = {
  outdated: { label: "Ce n'est plus vrai", lookAt: "Ouvre la source : la documentation est-elle à jour ?" },
  incomplete: { label: "Il en manque", lookAt: "Teste la recherche : quel passage n'a pas été trouvé ?" },
  off_topic: { label: "Ce n'est pas ma question", lookAt: "Compare la question tapée et « Compris comme »." },
  incorrect: { label: "C'est faux", lookAt: "Compare la réponse avec le texte de ses sources." },
};
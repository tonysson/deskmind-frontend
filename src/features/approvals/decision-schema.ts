import { z } from "zod";

// Les règles du formulaire de décision, recopiées du backend (approval-controller.ts).
// Une union DISCRIMINÉE : la règle de la note dépend du bouton cliqué.
//  - approuver : note facultative ;
//  - refuser   : motif obligatoire (au moins 3 caractères), car un refus doit s'expliquer.
const note = z.string().trim().max(500, "500 caractères maximum.");

export const decisionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), note }),
  z.object({ action: z.literal("reject"), note: note.min(3, "Indique le motif du refus (3 caractères minimum).") }),
]);

export type DecisionInput = z.input<typeof decisionSchema>;
export type DecisionAction = DecisionInput["action"];

import { z } from "zod";

// Les règles du formulaire « Poser une question ».
// Mêmes limites que le backend (ask-controller.ts), recopiées : deux projets séparés.
// Le front valide pour AIDER l'utilisateur (message immédiat) ; le backend valide pour se PROTÉGER.
// Si les deux divergent un jour, c'est le backend qui a raison (400).
export const QUESTION_MAX = 1000;

export const askFormSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Écris au moins 3 caractères.")
    .max(QUESTION_MAX, `${QUESTION_MAX} caractères maximum.`),
  publicOnly: z.boolean(),
});

export type AskFormInput = z.input<typeof askFormSchema>; // ce que l'utilisateur tape
export type AskFormOutput = z.output<typeof askFormSchema>; // ce qu'on envoie (question nettoyée)

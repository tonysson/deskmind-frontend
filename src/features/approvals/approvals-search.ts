import { z } from "zod";
import { APPROVAL_STATUSES } from "./types";

// Les paramètres d'URL de /approvals. L'URL est une ENTRÉE comme une autre : n'importe qui peut taper
// /approvals?status=n'importe-quoi, ou suivre un vieux lien. On la valide comme un formulaire.
//  - .default("pending") : /approvals sans paramètre = la file d'attente ;
//  - .catch("pending")   : une valeur inconnue ne casse pas la page, on retombe sur la file d'attente.
//  - 5.2d-2 : after / before = le curseur de la page (comme /knowledge). Abîmé → le serveur répond 400.
export const approvalsSearchSchema = z.object({
  status: z.enum(APPROVAL_STATUSES).default("pending").catch("pending"),
  after: z.string().max(500).optional().catch(undefined),
  before: z.string().max(500).optional().catch(undefined),
});

export type ApprovalsSearch = z.output<typeof approvalsSearchSchema>;
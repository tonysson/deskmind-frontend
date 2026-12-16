import { z } from "zod";
import { APPROVAL_STATUSES } from "./types";

// Les paramètres d'URL de /approvals. L'URL est une ENTRÉE comme une autre : n'importe qui peut taper
// /approvals?status=n'importe-quoi, ou suivre un vieux lien. On la valide comme un formulaire.
//  - .default("pending") : /approvals sans paramètre = la file d'attente ;
//  - .catch("pending")   : une valeur inconnue ne casse pas la page, on retombe sur la file d'attente.
export const approvalsSearchSchema = z.object({
  status: z.enum(APPROVAL_STATUSES).default("pending").catch("pending"),
});

export type ApprovalsSearch = z.output<typeof approvalsSearchSchema>;

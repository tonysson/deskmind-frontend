import { z } from "zod";

// 9.1b : les mêmes tailles que le backend, qui revérifie tout.
export const newTicketSchema = z.object({
  requesterEmail: z.string().trim().pipe(z.email("Saisis une adresse e-mail valide.")),
  subject: z.string().trim().min(1, "Le sujet est obligatoire.").max(200, "200 caractères au maximum."),
  body: z.string().trim().min(1, "Le message est obligatoire.").max(8_000, "8 000 caractères au maximum."),
});
export type NewTicketInput = z.input<typeof newTicketSchema>;
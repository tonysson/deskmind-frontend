import { z } from "zod";

// 8.5g : les rôles d'une personne chez un client (les mêmes que le backend, sans « operator »).
export const MEMBER_ROLES = ["agent", "team_lead", "head_of_support", "admin"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const ROLE_LABEL: Record<MemberRole, string> = {
  agent: "Agent support",
  team_lead: "Responsable d'équipe",
  head_of_support: "Directeur du support",
  admin: "Administrateur",
};

// Pour le CONFORT (une réponse immédiate) : le backend revérifie tout.
export const inviteSchema = z.object({
  email: z.string().trim().pipe(z.email("Saisis une adresse e-mail valide.")),
  role: z.enum(MEMBER_ROLES),
});
export type InviteInput = z.input<typeof inviteSchema>;
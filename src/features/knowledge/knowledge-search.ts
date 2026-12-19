import { z } from "zod";
import { DOCUMENT_FILTERS } from "./types";

// Tout l'état de la liste vit dans l'URL : /knowledge?filter=repository&q=tva&after=…
// F5, Précédent du navigateur et un lien partagé retrouvent EXACTEMENT la même page.
// Une valeur abîmée retombe sur un défaut au lieu de casser la page.
export const knowledgeSearchSchema = z.object({
  filter: z.enum(DOCUMENT_FILTERS).default("all").catch("all"),
  q: z.string().max(100).default("").catch(""),
  after: z.string().max(500).optional().catch(undefined), // page suivante
  before: z.string().max(500).optional().catch(undefined), // page précédente
});

export type KnowledgeSearch = z.infer<typeof knowledgeSearchSchema>;
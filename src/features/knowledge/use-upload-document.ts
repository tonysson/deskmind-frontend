import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPostForm } from "../../lib/api";
import type { Audience, SubmitResult } from "./types";
import { documentKeys } from "./use-documents";

// Déposer UN fichier. Une action → une mutation (comme approuver / refuser).
export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, audience }: { file: File; audience: Audience }) => {
      const form = new FormData();
      // 5.3c-2 : les champs TEXTE avant le fichier (multer lit le formulaire dans l'ordre).
      form.append("audience", audience); // utilisé pour un PDF seulement (un Markdown a la sienne dans son en-tête)
      form.append("file", file); // le nom du champ attendu par multer : upload.single("file")
      return apiPostForm<SubmitResult>("/knowledge/documents", form);
    },
    // La liste est périmée : on la relit. Le document y apparaît « En file »,
    // ce qui déclenche à son tour le statut en direct (refetchInterval de use-documents.ts).
    onSettled: () => queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });
}
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPostForm } from "../../lib/api";
import type { SubmitResult } from "./types";
import { documentKeys } from "./use-documents";

// Déposer UN fichier. Une action → une mutation (comme approuver / refuser).
export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file); // le nom du champ attendu par multer : upload.single("file")
      return apiPostForm<SubmitResult>("/knowledge/documents", form);
    },
    // La liste est périmée : on la relit. Le document y apparaît « En file »,
    // ce qui déclenche à son tour le statut en direct (refetchInterval de use-documents.ts).
    onSettled: () => queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });
}
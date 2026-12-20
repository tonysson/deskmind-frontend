import { ErrorCode, type Accept, type FileRejection } from "react-dropzone";

// Les MÊMES règles que le backend (MAX_UPLOAD_BYTES, .md et .pdf), recopiées ici pour le CONFORT :
// l'admin voit tout de suite qu'un fichier est refusé, sans attendre un aller-retour. Le serveur revérifie tout.
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 5.3c-2 : 2 → 10 Mo (les PDF)
export const MAX_FILES_PER_DROP = 10;

// L'extension compte autant que le type MIME : sous Windows, un .md arrive souvent avec un type vide.
export const ACCEPTED: Accept = { "text/markdown": [".md"], "application/pdf": [".pdf"] };

const REASON: Record<string, string> = {
  [ErrorCode.FileInvalidType]: "seuls les fichiers Markdown (.md) et PDF (.pdf) sont acceptés",
  [ErrorCode.FileTooLarge]: "fichier trop volumineux (10 Mo maximum)",
  [ErrorCode.TooManyFiles]: `${MAX_FILES_PER_DROP} fichiers maximum à la fois`,
};

export function rejectionMessage(rejection: FileRejection): string {
  return rejection.errors.map((e) => REASON[e.code] ?? e.message).join(", ");
}
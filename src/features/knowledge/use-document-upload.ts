import { useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { describeError } from "../../lib/describe-error";
import type { Audience } from "./types";
import { ACCEPTED, MAX_FILES_PER_DROP, MAX_UPLOAD_BYTES, rejectionMessage } from "./upload-rules";
import { useUploadDocument } from "./use-upload-document";

// Le suivi d'UN fichier déposé, de l'envoi à la réponse du serveur.
export type UploadState = "sending" | "queued" | "unchanged" | "rejected";
export interface UploadLine {
  key: string;
  name: string;
  state: UploadState;
  message?: string;
}

// 5.2e : la LOGIQUE d'import, sortie du composant. Deux éléments de la page s'en servent :
// la zone de dépôt (glisser, ou lien « parcours ton ordinateur ») et le bouton « Importer des fichiers »
// de l'en-tête (open() ouvre le même sélecteur). Une seule zone react-dropzone, une seule file d'envoi.
export function useDocumentUpload() {
  const upload = useUploadDocument();
  const [lines, setLines] = useState<UploadLine[]>([]);
  // 5.3c-2 : la visibilité des PDF importés. « internal » par défaut : l'admin doit CHOISIR de les montrer aux clients.
  const [audience, setAudience] = useState<Audience>("internal");

  const update = (key: string, patch: Partial<UploadLine>) =>
    setLines((all) => all.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  async function send(accepted: File[], rejected: FileRejection[]) {
    const items = accepted.map((file) => ({ key: crypto.randomUUID(), file }));
    // Les refus du NAVIGATEUR (mauvais type, trop gros) : affichés tout de suite, jamais envoyés.
    const refused: UploadLine[] = rejected.map((r) => ({
      key: crypto.randomUUID(), name: r.file.name, state: "rejected", message: rejectionMessage(r),
    }));
    setLines((all) => [...items.map((i): UploadLine => ({ key: i.key, name: i.file.name, state: "sending" })), ...refused, ...all]);

    // UN PAR UN, pas en parallèle : chaque import coûte 2 points de la limite de débit (5.1d-2),
    // et l'ordre d'arrivée reste celui de la liste.
    for (const { key, file } of items) {
      try {
        const result = await upload.mutateAsync({ file, audience });
        update(key, { state: result.queued ? "queued" : "unchanged", message: result.document.id });
      } catch (error) {
        // Les refus du SERVEUR (en-tête invalide, mauvais tenant, 413, 429…) : la phrase vient de l'API.
        update(key, { state: "rejected", message: describeError(error).detail });
      }
    }
  }

  const dropzone = useDropzone({
    accept: ACCEPTED,
    maxSize: MAX_UPLOAD_BYTES,
    maxFiles: MAX_FILES_PER_DROP,
    multiple: true,
    noClick: true, // un clic n'importe où dans la zone n'ouvre rien : seuls le lien et le bouton le font
    onDrop: (accepted, rejected) => void send(accepted, rejected),
  });

  return {
    ...dropzone,
    lines,
    audience,
    setAudience,
    clearLines: () => setLines([]),
    sending: lines.some((l) => l.state === "sending"),
  };
}

export type DocumentUpload = ReturnType<typeof useDocumentUpload>;
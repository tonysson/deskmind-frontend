import { useQuery } from "@tanstack/react-query";
import { ImagePlus, ScanText } from "lucide-react";
import { useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { ErrorPanel } from "../../components/ErrorPanel";
import { describeError } from "../../lib/describe-error";
import { AttachmentFacts } from "./AttachmentFacts";
import { type Attachment, attachmentsQuery, attachmentUrl, useAddAttachment, useReadAttachment } from "./use-attachments";
import styles from "./TicketAttachments.module.scss";

const MAX_BYTES = 10 * 1024 * 1024; // comme le backend, qui revérifie tout

// 9.2a : les captures d'écran d'un ticket. Trois façons d'en ajouter : le bouton, le glisser-déposer, ou Ctrl+V.
export function TicketAttachments({ ticketId, closed }: { ticketId: string; closed: boolean }) {
  const { data: images = [], isError, error, refetch } = useQuery(attachmentsQuery(ticketId));
  const add = useAddAttachment(ticketId);
  const read = useReadAttachment(ticketId);
  const { mutate: addImage } = add;
  const { mutate: readImage } = read;
  // 9.2b : une image jointe est lue tout de suite. Si la lecture échoue, l'image reste, avec un bouton pour réessayer.
  const attach = useCallback(
    (file: File) => addImage(file, { onSuccess: (image: Attachment) => readImage(image.id) }),
    [addImage, readImage],
  );

  const { getRootProps, getInputProps, isDragActive, open, fileRejections } = useDropzone({
    accept: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"] },
    maxSize: MAX_BYTES,
    multiple: false,
    noClick: true,
    noKeyboard: true,
    disabled: closed || add.isPending,
    onDropAccepted: ([file]) => file && attach(file),
  });

  // Une capture d'écran est déjà dans le presse-papiers : Ctrl+V suffit. Un TEXTE collé n'a pas de fichier : on n'y touche pas.
  useEffect(() => {
    if (closed) return;
    const onPaste = (event: ClipboardEvent) => {
      const image = [...(event.clipboardData?.files ?? [])].find((file) => file.type.startsWith("image/"));
      if (image) attach(image);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [closed, attach]);

  if (closed && images.length === 0) return null; // rien à montrer, rien à ajouter
  const rejected = fileRejections.length > 0 && "Image PNG, JPEG ou WebP, 10 Mo au maximum.";

  return (
    <section {...getRootProps({ className: isDragActive ? `${styles.zone} ${styles.dragging}` : styles.zone })} aria-label="Captures d'écran">
      {isError && <ErrorPanel error={error} onRetry={() => refetch()} />}
      {images.map((image, index) => (
        <div key={image.id} className={styles.item}>
          <a href={attachmentUrl(ticketId, image.id)} target="_blank" rel="noreferrer" className={styles.thumbnail}>
            <img src={attachmentUrl(ticketId, image.id)} alt={`Capture d'écran ${index + 1}`} width={image.width} height={image.height} />
          </a>
          {image.facts ? (
            <AttachmentFacts facts={image.facts} />
          ) : (
            !closed && (
              <button type="button" className={styles.add} onClick={() => readImage(image.id)} disabled={read.isPending}>
                <ScanText size={18} aria-hidden="true" />
                {read.isPending && read.variables === image.id ? "Lecture en cours…" : "Lire la capture"}
              </button>
            )
          )}
        </div>
      ))}
      {!closed && (
        <button type="button" className={styles.add} onClick={open} disabled={add.isPending}>
          <ImagePlus size={18} aria-hidden="true" />
          {add.isPending ? "Envoi…" : isDragActive ? "Dépose l'image ici" : "Joindre ou coller une capture"}
        </button>
      )}
      {(add.isError || rejected) && (
        <p className={styles.error} role="alert">
          {rejected || describeError(add.error).detail}
        </p>
      )}
      {read.isError && (
        <p className={styles.error} role="alert">
          {describeError(read.error).detail}
        </p>
      )}
      <input {...getInputProps()} />
    </section>
  );
}
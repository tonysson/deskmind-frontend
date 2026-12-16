import { firstErrorMessage } from "../lib/form-errors";
import styles from "./FieldError.module.scss";

// Le message d'erreur d'un champ. Son `id` est relié au champ par aria-describedby :
// le lecteur d'écran lit l'erreur quand le focus arrive sur le champ.
export function FieldError({ id, errors, show }: { id: string; errors: readonly unknown[]; show: boolean }) {
  const message = show ? firstErrorMessage(errors) : undefined;
  return (
    // L'élément existe toujours (même vide) : sinon aria-describedby pointerait vers rien.
    <p id={id} className={styles.error} role={message ? "alert" : undefined}>
      {message}
    </p>
  );
}

import { RotateCw, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { describeError } from "../lib/describe-error";
import styles from "./ErrorPanel.module.scss";

interface Props {
  error: unknown;
  onRetry?: () => void; // absent : pas de bouton (rien à relancer)
}

// L'affichage COMMUN des erreurs : quoi, pourquoi, que faire. Partagé par toutes les fonctionnalités.
export function ErrorPanel({ error, onRetry }: Props) {
  const info = describeError(error);
  const wait = useCountdown(info.retryAfterSeconds, error);

  return (
    // role="alert" : un lecteur d'écran annonce l'erreur dès qu'elle apparaît.
    <div className={styles.panel} role="alert">
      <span className={styles.icon} aria-hidden="true">
        <TriangleAlert size={20} />
      </span>
      <div className={styles.text}>
        <p className={styles.title}>{info.title}</p>
        <p className={styles.detail}>{info.detail}</p>
        {info.requestId && <p className={styles.ref}>Référence pour le support : {info.requestId}</p>}
        {info.retryable && onRetry && (
          <button type="button" onClick={onRetry} disabled={wait > 0}>
            <RotateCw size={16} aria-hidden="true" /> {wait > 0 ? `Réessayer (${wait} s)` : "Réessayer"}
          </button>
        )}
      </div>
    </div>
  );
}

// Compte à rebours en secondes, qui repart à chaque NOUVELLE erreur.
function useCountdown(seconds: number | null, error: unknown): number {
  const [left, setLeft] = useState(seconds ?? 0);
  useEffect(() => {
    if (!seconds) return;
    const end = Date.now() + seconds * 1000;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    const timer = setInterval(tick, 250);
    const first = setTimeout(tick, 0); // mise à jour immédiate, sans attendre le premier intervalle
    return () => {
      clearInterval(timer);
      clearTimeout(first);
    };
  }, [seconds, error]);
  return left;
}
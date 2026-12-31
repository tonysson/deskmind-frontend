import styles from "./Skeleton.module.scss";

interface SkeletonProps {
  label: string; // ce qui charge : lu par les lecteurs d'écran, invisible à l'écran
  rows: number; // combien de barres : à peu près la hauteur du contenu attendu
}

// Des silhouettes grises à la place du contenu qui charge : on voit déjà la forme de ce qui arrive.
export function Skeleton({ label, rows }: SkeletonProps) {
  return (
    <div className={styles.skeleton} role="status">
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className={styles.bar} aria-hidden="true" />
      ))}
    </div>
  );
}
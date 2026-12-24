import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import styles from "./NotFound.module.scss";

interface NotFoundProps {
  asked: string; // ce que l'utilisateur cherchait : une adresse, un numéro de ticket…
  title: string;
  children: ReactNode; // l'explication, en une phrase
  actions: ReactNode; // où aller maintenant : des <Link>, le premier est mis en avant
}

// « Introuvable », raconté comme une conversation DeskMind : ce qu'on a demandé à droite, la réponse à gauche.
// Le même dessin partout ; chaque route fournit ses mots et ses liens.
export function NotFound({ asked, title, children, actions }: NotFoundProps) {
  return (
    <section className={styles.exchange}>
      <p className={styles.asked}>
        <span className="visually-hidden">Demandé : </span>
        {asked}
      </p>
      <div className={styles.answer}>
        <span className={styles.logo} aria-hidden="true" />
        <div>
          <h1>{title}</h1>
          <p className={styles.detail}>{children}</p>
          <nav className={styles.actions} aria-label="Continuer vers">
            {actions}
          </nav>
        </div>
      </div>
    </section>
  );
}

// Une adresse qui ne correspond à aucune page.
export function UnknownAddress({ actions }: { actions: ReactNode }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  return (
    <NotFound asked={pathname} title="Je ne trouve pas cette page." actions={actions}>
      L'adresse contient peut-être une faute de frappe, ou la page a changé de place.
    </NotFound>
  );
}
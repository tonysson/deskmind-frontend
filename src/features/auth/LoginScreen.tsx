import { ArrowRight } from "lucide-react";
import styles from "./LoginScreen.module.scss";

// Les raisons que le backend met dans l'adresse (/login?error=…), traduites pour l'utilisateur.
const MESSAGES: Record<string, string> = {
  not_invited: "Ce compte n'a pas accès à DeskMind. Demande une invitation à ton administrateur.",
  expired: "Ta session a expiré. Reconnecte-toi pour continuer.",
  unavailable: "Le service de connexion est momentanément indisponible. Réessaie dans quelques minutes.",
  failed: "La connexion n'a pas abouti. Réessaie.",
};

export function LoginScreen({ error }: { error: string | undefined }) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.brand}>
          <span className={styles.logo} aria-hidden="true" />
          DeskMind
        </p>
        <h1>Connexion</h1>
        <p className={styles.detail}>Accède à l'espace support de ton entreprise.</p>
        {/* Un code inconnu (adresse modifiée à la main) donne le message général, jamais le texte de l'adresse. */}
        {error && (
          <p className={styles.error} role="alert">
            {MESSAGES[error] ?? MESSAGES.failed}
          </p>
        )}
        {/* Un vrai lien, pas un fetch ni un <Link> : le navigateur doit QUITTER le front pour aller chez Auth0. */}
        <a className={styles.submit} href="/api/auth/login">
          Se connecter <ArrowRight size={18} aria-hidden="true" />
        </a>
      </div>
    </main>
  );
}
import { useMutation } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { apiPost } from "../../lib/api";
import styles from "./LogoutButton.module.scss";

// Deux sessions à fermer : la nôtre (le POST supprime la ligne en base et le cookie), puis celle d'Auth0 (logoutUrl).
// Sans la seconde, cliquer sur « Se connecter » reconnecterait la même personne sans mot de passe.
export function LogoutButton() {
  const logout = useMutation({
    mutationFn: () => apiPost<{ logoutUrl: string }>("/auth/logout"),
    // On QUITTE la page : tout ce que l'onglet gardait en mémoire (tickets, réponses) disparaît avec elle.
    onSuccess: ({ logoutUrl }) => window.location.assign(logoutUrl),
  });

  return (
    <button
      type="button"
      className={logout.isError ? `${styles.logout} ${styles.failed}` : styles.logout}
      onClick={() => logout.mutate()}
      disabled={logout.isPending || logout.isSuccess}
      aria-label={logout.isError ? "La déconnexion a échoué, réessayer" : "Se déconnecter"}
    >
      <LogOut size={20} aria-hidden="true" />
      {/* Deux textes, comme dans le menu : le court sous l'icône (tablette), le complet à côté (téléphone, bureau). */}
      <span className={styles.short}>{logout.isError ? "Réessayer" : "Quitter"}</span>
      <span className={styles.label}>{logout.isError ? "Échec, réessayer" : "Se déconnecter"}</span>
    </button>
  );
}
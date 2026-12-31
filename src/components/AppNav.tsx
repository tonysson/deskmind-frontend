import { Link, useMatches, type LinkProps } from "@tanstack/react-router";
import { BadgeCheck, BookOpen, Building2, Ellipsis, Inbox, MessageCircleQuestionMark, ThumbsUp, Wallet, type LucideIcon } from "lucide-react";
import { LogoutButton } from "../features/auth/LogoutButton";
import type { Me } from "../features/me/use-me";
import { usePopover } from "../lib/use-popover";
import styles from "./AppNav.module.scss";
import { ThemeSelect } from "./ThemeSelect";

interface Entry {
  to: LinkProps["to"] & string;
  label: string; // le nom complet : menu du bureau, panneau « Plus »
  short: string; // sous l'icône : téléphone, tablette
  icon: LucideIcon;
}

const TICKETS: Entry = { to: "/tickets", label: "Tickets", short: "Tickets", icon: Inbox };
const ASK: Entry = { to: "/ask", label: "Poser une question", short: "Question", icon: MessageCircleQuestionMark };
const APPROVALS: Entry = { to: "/approvals", label: "Validations", short: "Validations", icon: BadgeCheck };
const KNOWLEDGE: Entry = { to: "/knowledge", label: "Connaissances", short: "Base", icon: BookOpen };
const QUALITY: Entry = { to: "/quality", label: "Qualité", short: "Qualité", icon: ThumbsUp };
const USAGE: Entry = { to: "/usage", label: "Consommation", short: "Conso", icon: Wallet };
const CLIENTS: Entry = { to: "/clients", label: "Clients", short: "Clients", icon: Building2 };

interface AppNavProps {
  permissions: Me["permissions"] | undefined; // absentes tant que /me n'a pas répondu
  toDecide: number; // le compteur de Validations
}

// UN menu, TROIS formes : barre en bas (téléphone), colonne d'icônes (tablette), menu complet (bureau).
// Le HTML est le même partout : c'est AppNav.module.scss qui change la forme.
export function AppNav({ permissions, toDecide }: AppNavProps) {
  const { setPanel, close } = usePopover(640); // $tablet, dans _variables.scss : à partir de là, plus de panneau

  // 8.3b : l'équipe DeskMind est À CÔTÉ des clients. Elle a son écran, et aucun des leurs.
  const main = permissions?.viewTenants ? [CLIENTS] : [TICKETS, ASK, APPROVALS];
  // 5.2a : une entrée n'apparaît que si le SERVEUR dit qu'on a le droit (GET /me).
  const others = permissions?.viewTenants
    ? []
    : [permissions?.manageKnowledge && KNOWLEDGE, permissions?.viewAgentQuality && QUALITY, permissions?.viewAiUsage && USAGE].filter((entry) => !!entry);

  return (
    <header className={styles.header}>
      {/* 8.3b : « / » choisit le premier écran selon la personne (voir routes/index.tsx). */}
      <Link to="/" className={styles.brand} aria-label="DeskMind, accueil">
        <span className={styles.logo} aria-hidden="true" />
        <span className={styles.name}>DeskMind</span>
      </Link>

      <nav className={styles.nav} aria-label="Menu principal">
        {main.map((entry) => (
          <NavLink key={entry.to} entry={entry} count={entry === APPROVALS ? toDecide : 0} />
        ))}

        {/* Téléphone seulement : ouvre le panneau juste en dessous. Le NAVIGATEUR gère l'ouverture (attribut popover) :
            toucher à côté ou appuyer sur Échap le ferme, sans état React. */}
        <button type="button" className={styles.moreButton} popoverTarget="nav-more">
          <Ellipsis size={22} aria-hidden="true" />
          Plus
        </button>
        <div
          ref={setPanel}
          id="nav-more"
          popover="auto"
          className={styles.more}
          onClick={(e) => {
            if ((e.target as Element).closest("a")) close(); // un lien choisi : le panneau a fini son travail
          }}
        >
          {others.map((entry) => (
            <NavLink key={entry.to} entry={entry} count={0} />
          ))}
          <div className={styles.account}>
            <ThemeSelect />
            <LogoutButton />
          </div>
        </div>
      </nav>
    </header>
  );
}

function NavLink({ entry, count }: { entry: Entry; count: number }) {
  const Icon = entry.icon;
  // La page AFFICHÉE. L'adresse, elle, change dès le clic : le trait sauterait avant le début de l'animation.
  const shown = useMatches({ select: (matches) => matches.at(-1)?.pathname ?? "" });
  const hasMarker = shown === entry.to || shown.startsWith(`${entry.to}/`);
  return (
    // activeProps : le lien de la page actuelle reçoit cette classe (et aria-current="page").
    <Link to={entry.to} className={styles.link} activeProps={{ className: styles.active }}>
      {/* Un seul trait dans la page : le navigateur l'anime d'un lien à l'autre. */}
      {hasMarker && <span className={styles.marker} aria-hidden="true" />}
      <Icon size={22} aria-hidden="true" />
      <span className={styles.short}>{entry.short}</span>
      <span className={styles.label}>{entry.label}</span>
      {count > 0 && <span className={styles.count}>{count}</span>}
    </Link>
  );
}
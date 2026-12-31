import { Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { applyThemePreference, readThemePreference, type ThemePreference } from "../lib/theme";
import styles from "./ThemeSelect.module.scss";

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Clair", icon: Sun },
  { value: "dark", label: "Sombre", icon: Moon },
  { value: "system", label: "Système", icon: Monitor },
];

// Trois choix, tous visibles : une liste à ouvrir n'apporterait rien.
// Ce sont de vrais boutons radio, cachés sous leur libellé : les flèches du clavier marchent sans une ligne de plus.
// L'état React ne sert qu'à afficher le choix : la vérité est data-theme sur <html> (et localStorage).
export function ThemeSelect() {
  const [preference, setPreference] = useState<ThemePreference>(readThemePreference);

  return (
    <fieldset className={styles.theme}>
      <legend className="visually-hidden">Thème</legend>
      {THEMES.map(({ value, label, icon: Icon }) => (
        <label key={value} title={label}>
          <input
            type="radio"
            name="theme"
            className="visually-hidden"
            checked={preference === value}
            onChange={() => {
              applyThemePreference(value);
              setPreference(value);
            }}
          />
          <Icon size={17} aria-hidden="true" />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
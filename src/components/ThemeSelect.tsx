import { useState } from "react";
import { applyThemePreference, readThemePreference, type ThemePreference } from "../lib/theme";
import styles from "./ThemeSelect.module.scss";

const LABEL: Record<ThemePreference, string> = { system: "Système", light: "Clair", dark: "Sombre" };

// Un <select> natif : accessible au clavier et au lecteur d'écran sans une ligne de plus.
// L'état React ne sert qu'à afficher le choix : la vérité est data-theme sur <html> (et localStorage).
export function ThemeSelect() {
  const [preference, setPreference] = useState<ThemePreference>(readThemePreference);

  return (
    <label className={styles.theme}>
      Thème
      <select
        value={preference}
        onChange={(e) => {
          const next = e.target.value as ThemePreference;
          applyThemePreference(next);
          setPreference(next);
        }}
      >
        {(Object.keys(LABEL) as ThemePreference[]).map((value) => (
          <option key={value} value={value}>
            {LABEL[value]}
          </option>
        ))}
      </select>
    </label>
  );
}

// Le choix de thème de l'utilisateur : « système » (par défaut), « clair » ou « sombre ».
// - stocké dans localStorage (survit au F5 et à la fermeture du navigateur) ;
// - appliqué par l'attribut data-theme sur <html>, que le CSS lit (styles/theme.scss).
export type ThemePreference = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "deskmind.theme"; // même clé que public/theme-init.js

export function readThemePreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export function applyThemePreference(preference: ThemePreference): void {
  const root = document.documentElement;
  if (preference === "system") delete root.dataset.theme; // le CSS suit alors prefers-color-scheme
  else root.dataset.theme = preference;
  try {
    if (preference === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // stockage interdit : le choix vaut pour cette page seulement
  }
}

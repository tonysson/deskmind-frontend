// Applique le thème choisi AVANT le premier affichage, pour éviter le « flash » de thème clair.
// Ce script est chargé de façon BLOQUANTE dans <head> : il s'exécute avant que React (et même le CSS)
// ne peigne quoi que ce soit. Fichier séparé (pas de script en ligne) : compatible avec une CSP stricte.
// Même clé que src/lib/theme.ts (THEME_STORAGE_KEY).
try {
  var theme = localStorage.getItem("deskmind.theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch (e) {
  // localStorage interdit (navigation privée stricte) : on suit le système.
}

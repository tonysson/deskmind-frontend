// « 28/11/2026 · 10:00 » : la date et l'heure du navigateur (fuseau de l'utilisateur), en français.
// Un seul formateur pour toute l'app (liste des tickets, en-tête du ticket…).
const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" });
const time = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${date.format(d)} · ${time.format(d)}`;
}

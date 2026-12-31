// « 28/11/2026 · 10:00 » : la date et l'heure du navigateur (fuseau de l'utilisateur), en français.
// Un seul formateur pour toute l'app (liste des tickets, en-tête du ticket…).
const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" });
const time = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });

export const formatDate = (iso: string) => date.format(new Date(iso));
export const formatTime = (iso: string) => time.format(new Date(iso));
export const formatDateTime = (iso: string) => `${formatDate(iso)} · ${formatTime(iso)}`;
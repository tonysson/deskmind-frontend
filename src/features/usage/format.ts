import type { AiService, DailyCost, MonthlyAiUsage } from "./use-ai-usage";

// Sous 10 centimes, il faut 4 décimales : une question coûte 0,0023 $, et « 0,00 $ » ne dirait rien.
// \u00a0 = espace insécable : le « $ » ne passe jamais seul à la ligne.
const small = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const large = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tiny = new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 2 }); // 0,000031 : sinon on lirait « 0,0000 $ »
export function formatDollars(value: number): string {
  const format = value > 0 && value < 0.0001 ? tiny : value > 0 && value < 0.1 ? small : large;
  return `${format.format(value)}\u00a0$`;
}

// « < 1 % » plutôt que « 0 % » : 0 % voudrait dire « rien dépensé ».
export function formatPercent(share: number): string {
  if (share > 0 && share < 0.01) return "<\u00a01\u00a0%";
  return `${Math.floor(share * 100 + 1e-9)}\u00a0%`; // jamais arrondi vers le haut : 99,6 % n'est pas « 100 % utilisé »
}

// timeZone UTC : « 2026-12-01 » est minuit UTC. À New York, ce serait encore le 30 novembre.
const utc = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" });
const monthYear = utc({ month: "long", year: "numeric" });
const monthOnly = utc({ month: "long" });
const longDay = utc({ weekday: "long", day: "numeric", month: "long" });
const shortDay = utc({ day: "numeric", month: "short" });
export const formatMonth = (month: string) => monthYear.format(new Date(`${month}-01`));
export const formatLongDay = (day: string) => longDay.format(new Date(day));
export const formatShortDay = (day: string) => shortDay.format(new Date(day));

// « 2026-12 » → « 1er janvier » : le jour où le compteur repart de zéro.
export function formatResetDate(month: string): string {
  const [year, monthNumber] = splitMonth(month);
  return `1er ${monthOnly.format(new Date(Date.UTC(year, monthNumber, 1)))}`; // les mois de Date.UTC commencent à 0
}

const splitMonth = (month: string) => month.split("-").map(Number) as [year: number, monthNumber: number];

// L'ordre est aussi celui des couleurs et des étages du graphique : il ne dépend jamais des montants.
export const SERVICES: { service: AiService; name: string; detail: string }[] = [
  { service: "rerank", name: "Classement des résultats", detail: "Sélection des passages les plus pertinents" },
  { service: "llm", name: "Modèle de langage", detail: "Réponses, assistant de tickets, import de documents" },
];

export type UsageState = "ok" | "reached" | "blocked";

// Les mêmes seuils que AiBudgetService. Ici, c'est seulement pour l'AFFICHAGE : c'est le serveur qui coupe.
export function usageState({ spentUsd, budgetUsd, limitUsd }: Pick<MonthlyAiUsage, "spentUsd" | "budgetUsd" | "limitUsd">): UsageState  {
  if (spentUsd >= limitUsd) return "blocked";
  return spentUsd >= budgetUsd ? "reached" : "ok";
}

const daysInMonth = (month: string) => {
  const [year, monthNumber] = splitMonth(month);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate(); // le jour 0 du mois suivant = le dernier de celui-ci
};

// L'API n'envoie que les jours avec une dépense. Le graphique a besoin de TOUS les jours : un trou est une information.
export function everyDayOf({ month, days }: MonthlyAiUsage): DailyCost[] {
  const known = new Map(days.map((d) => [d.day, d]));
  return Array.from({ length: daysInMonth(month) }, (_, i) => {
    const day = `${month}-${String(i + 1).padStart(2, "0")}`;
    return known.get(day) ?? { day, costUsd: 0, byService: {} };
  });
}

// La moyenne compte aussi les jours SANS dépense. La projection : cette moyenne, tenue jusqu'à la fin du mois.
export function pace({ month, spentUsd }: MonthlyAiUsage, now = new Date()): { perDay: number; endOfMonth: number } {
  const total = daysInMonth(month);
  const elapsed = now.toISOString().startsWith(month) ? now.getUTCDate() : total;
  return { perDay: spentUsd / elapsed, endOfMonth: (spentUsd / elapsed) * total };
}

// L'axe vertical : 2 à 5 graduations « rondes » (1, 2 ou 5 × une puissance de 10), et la dernière dépasse le maximum.
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((s) => s >= rough)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}
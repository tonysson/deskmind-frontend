import { useState, type PointerEvent } from "react";
import { axisTicks, everyDayOf, formatDollars, formatLongDay, formatMonth, formatShortDay, SERVICES } from "./format";
import type { AiService, MonthlyAiUsage } from "./use-ai-usage";
import styles from "./DailyCostChart.module.scss";

// Une barre par jour, avec un étage par service. Au-dessus, les montants du jour qu'on montre (doigt ou souris).
// Pas d'infobulle : sous un doigt, on ne la lirait pas, et près du bord elle sortirait de l'écran.
export function DailyCostChart({ usage }: { usage: MonthlyAiUsage }) {
  const [picked, setPicked] = useState<number | null>(null); // l'index du jour montré ; null = le mois entier
  const days = everyDayOf(usage);
  const ticks = axisTicks(Math.max(...days.map((d) => d.costUsd)));
  const top = ticks.at(-1) || 1; // un mois vide : l'axe a une seule graduation, 0
  const percent = (value: number) => `${(value / top) * 100}%`;

  const day = picked === null ? undefined : days[picked];
  const costOf = (service: AiService) =>
    day ? (day.byService[service] ?? 0) : (usage.services.find((s) => s.service === service)?.costUsd ?? 0);

  // Les colonnes font 9 px sur un téléphone : trop fines pour les viser. On calcule le jour d'après la position dans le graphique.
  function pick(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * days.length);
    setPicked(Math.max(0, Math.min(days.length - 1, index)));
  }

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.readout}>
        <p>
          <span>{day ? formatLongDay(day.day) : formatMonth(usage.month)}</span>
          <strong>{formatDollars(day ? day.costUsd : usage.spentUsd)}</strong>
        </p>
        {/* La légende porte aussi les montants : une seule chose à lire. */}
        <ul>
          {SERVICES.map(({ service, name }) => (
            <li key={service}>
              <i data-service={service} aria-hidden="true" /> {name} <b>{formatDollars(costOf(service))}</b>
            </li>
          ))}
        </ul>
      </figcaption>

      {/* Le dessin est caché aux lecteurs d'écran : le tableau « Détail par jour » donne les mêmes chiffres. */}
      <div className={styles.chart} aria-hidden="true">
        <div className={styles.axis}>
          {ticks.map((tick) => (
            <span key={tick} style={{ bottom: percent(tick) }}>
              {tick === 0 ? "0 $" : formatDollars(tick)}
            </span>
          ))}
        </div>
        <div
          className={picked === null ? styles.plot : `${styles.plot} ${styles.picking}`}
          onPointerDown={pick}
          onPointerMove={pick}
          // À la souris, sortir du graphique revient au mois. Au doigt, le jour reste affiché : on vient de lever le doigt pour lire.
          onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}
        >
          {ticks.map((tick) => (
            <span key={tick} className={styles.gridline} style={{ bottom: percent(tick) }} />
          ))}
          {days.map(({ day: date, costUsd, byService }, i) => (
            <div key={date} className={i === picked ? `${styles.day} ${styles.picked}` : styles.day}>
              {/* Chaque barre pousse un peu après la précédente. */}
              <div className={styles.stack} style={{ height: percent(costUsd), animationDelay: `${i * 15}ms` }}>
                {SERVICES.map(({ service }) => {
                  const cost = byService[service] ?? 0;
                  return cost > 0 && <span key={service} data-service={service} style={{ flexGrow: cost / costUsd }} />;
                })}
              </div>
              {i % 7 === 0 && <span className={styles.label}>{formatShortDay(date)}</span>}
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
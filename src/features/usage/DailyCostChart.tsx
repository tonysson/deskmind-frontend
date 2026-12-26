import { axisTicks, everyDayOf, formatDollars, formatLongDay, formatShortDay, SERVICES } from "./format";
import type { MonthlyAiUsage } from "./use-ai-usage";
import styles from "./DailyCostChart.module.scss";

// 7.6b : une barre par jour, avec un étage par service. L'infobulle donne les montants exacts.
export function DailyCostChart({ usage }: { usage: MonthlyAiUsage }) {
  const days = everyDayOf(usage);
  const ticks = axisTicks(Math.max(...days.map((d) => d.costUsd)));
  const top = ticks.at(-1) || 1; // un mois vide : l'axe a une seule graduation, 0
  const percent = (value: number) => `${(value / top) * 100}%`;

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.legend}>
        {SERVICES.map(({ service, name }) => (
          <span key={service}>
            <i className={styles.swatch} data-service={service} /> {name}
          </span>
        ))}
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
        <div className={styles.plot}>
          {ticks.map((tick) => (
            <span key={tick} className={styles.gridline} style={{ bottom: percent(tick) }} />
          ))}
          {days.map(({ day, costUsd, byService }, i) => (
            <div key={day} className={styles.day}>
              <div className={styles.stack} style={{ height: percent(costUsd) }}>
                {SERVICES.map(({ service }) => {
                  const cost = byService[service] ?? 0;
                  return cost > 0 && <span key={service} data-service={service} style={{ flexGrow: cost / costUsd }} />;
                })}
              </div>
              {i % 7 === 0 && <span className={styles.label}>{formatShortDay(day)}</span>}
              <div className={styles.tooltip}>
                <strong>{formatLongDay(day)}</strong>
                {costUsd === 0 ? (
                  <span>Aucune dépense</span>
                ) : (
                  <>
                    {SERVICES.map(({ service, name }) => (
                      <span key={service}>
                        <i className={styles.swatch} data-service={service} /> {name}
                        <b>{formatDollars(byService[service] ?? 0)}</b>
                      </span>
                    ))}
                    <span className={styles.sum}>
                      Total <b>{formatDollars(costUsd)}</b>
                    </span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
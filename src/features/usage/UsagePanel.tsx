import { useQuery } from "@tanstack/react-query";
import { ListFilter, OctagonX, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Skeleton } from "../../components/Skeleton";
import { useCountUp } from "../../lib/use-count-up";
import { DailyCostChart } from "./DailyCostChart";
import { formatDollars, formatLongDay, formatMonth, formatPercent, formatResetDate, pace, SERVICES, usageState } from "./format";
import { aiUsageQuery, type AiService, type MonthlyAiUsage } from "./use-ai-usage";
import styles from "./UsagePanel.module.scss";

const clock = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });
const SERVICE_ICON: Record<AiService, typeof Sparkles> = { llm: Sparkles, rerank: ListFilter };

// Ce que l'entreprise a dépensé en IA ce mois-ci, et ce qu'il lui reste.
export function UsagePanel({ tenantName }: { tenantName: string }) {
  const { data: usage, isError, error, isFetching, dataUpdatedAt, refetch } = useQuery(aiUsageQuery);
  const refreshLabel = `Actualiser (mis à jour à ${clock.format(dataUpdatedAt)})`;

  return (
    <>
      <header className={styles.header}>
        <div>
          <h1>Consommation</h1>
          {/* De quelle entreprise parle-t-on ? La première question devant des montants. */}
          <p>
            <b>{tenantName}</b>
            {usage && `, ${formatMonth(usage.month)}`}
          </p>
        </div>
        {usage && (
          <button type="button" className={styles.refresh} onClick={() => refetch()} disabled={isFetching} aria-label={refreshLabel} title={refreshLabel}>
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        )}
      </header>

      {isError && <ErrorPanel error={error} onRetry={() => refetch()} />}
      {usage ? <Usage usage={usage} /> : !isError && <Skeleton label="Chargement de la consommation…" rows={12} />}
    </>
  );
}

function Usage({ usage }: { usage: MonthlyAiUsage }) {
  return (
    <>
      <BudgetCard usage={usage} />
      <section className={styles.card} aria-labelledby="usage-days">
        <h2 id="usage-days">Jour par jour</h2>
        {usage.days.length === 0 ? (
          <p className={styles.empty}>Aucune dépense ce mois-ci. Le graphique apparaîtra à la première question posée.</p>
        ) : (
          <>
            <DailyCostChart usage={usage} />
            <DaysTable usage={usage} />
          </>
        )}
      </section>
      {usage.services.length > 0 && <ServicesCard usage={usage} />}
      <p className={styles.note}>Montants estimés d'après les tarifs publics des fournisseurs. Journées en heure UTC.</p>
    </>
  );
}

// LA réponse de la page : combien, et jusqu'où on peut aller.
// UNE barre, vers le prochain seuil : le budget, puis, une fois dépassé, le plafond où l'IA s'arrête.
function BudgetCard({ usage }: { usage: MonthlyAiUsage }) {
  const { month, spentUsd, budgetUsd, limitUsd } = usage;
  const spent = useCountUp(spentUsd);
  const state = usageState(usage);
  const { perDay, endOfMonth } = pace(usage);
  const next = state === "ok" ? { name: "budget", max: budgetUsd } : { name: "plafond", max: limitUsd };
  const share = spentUsd / next.max;
  const reset = formatResetDate(month);

  return (
    <section className={`${styles.card} ${styles.budget}`} data-state={state} aria-label="Budget du mois">
      <p className={styles.spent}>
        <strong>{formatDollars(spent)}</strong> dépensés ce mois-ci
      </p>
      <div
        className={styles.meter}
        role="meter"
        aria-label={`Part du ${next.name}`}
        aria-valuemin={0}
        aria-valuemax={next.max}
        aria-valuenow={Math.min(spentUsd, next.max)}
        aria-valuetext={`${formatDollars(spentUsd)} sur ${formatDollars(next.max)}`}
      >
        {spentUsd > 0 && <span style={{ width: `${Math.min(100, share * 100)}%` }} />}
      </div>
      <p className={styles.meterLegend}>
        <span>
          <b>{formatPercent(share)}</b> du {next.name} de {formatDollars(next.max)}
        </span>
        <span>Remise à zéro le {reset}</span>
      </p>

      {/* Rien à signaler, rien à afficher : un message permanent finit par ne plus être lu. */}
      {state !== "ok" && (
        <p className={styles.notice} role="status">
          {state === "blocked" ? <OctagonX size={18} aria-hidden="true" /> : <TriangleAlert size={18} aria-hidden="true" />}
          {state === "blocked"
            ? `IA suspendue : le plafond de sécurité est atteint. Le service reprendra le ${reset}.`
            : `Le budget de ${formatDollars(budgetUsd)} est dépassé. L'IA reste disponible jusqu'au plafond de ${formatDollars(limitUsd)}.`}
        </p>
      )}

      <dl className={styles.figures}>
        <div>
          <dt>Moyenne par jour</dt>
          <dd>{formatDollars(perDay)}</dd>
        </div>
        <div>
          <dt>Prévu fin de mois</dt>
          <dd className={endOfMonth > budgetUsd ? styles.over : undefined}>{formatDollars(endOfMonth)}</dd>
        </div>
      </dl>
    </section>
  );
}

function ServicesCard({ usage }: { usage: MonthlyAiUsage }) {
  const total = usage.services.reduce((sum, s) => sum + s.costUsd, 0) || 1;
  return (
    <section className={styles.card} aria-labelledby="usage-services">
      <h2 id="usage-services">Par service</h2>
      <ul className={styles.services}>
        {usage.services.map(({ service, calls, costUsd }) => {
          const Icon = SERVICE_ICON[service];
          return (
            <li key={service} data-service={service}>
              <span className={styles.serviceIcon} aria-hidden="true">
                <Icon size={18} />
              </span>
              <div className={styles.serviceName}>
                <b>{SERVICES.find((s) => s.service === service)?.name}</b>
                <span>
                  {calls.toLocaleString("fr-FR")} {calls > 1 ? "appels" : "appel"}
                </span>
              </div>
              <div className={styles.servicePrice}>
                {formatDollars(costUsd)}
                <span>{formatPercent(costUsd / total)}</span>
              </div>
              <span className={styles.share} aria-hidden="true">
                <span style={{ width: `${(costUsd / total) * 100}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Les chiffres du graphique en texte : au clavier, avec un lecteur d'écran, ou pour les copier.
function DaysTable({ usage }: { usage: MonthlyAiUsage }) {
  return (
    <details className={styles.days}>
      <summary>Voir les chiffres</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Jour</th>
            {SERVICES.map(({ service, name }) => (
              <th key={service} scope="col" className={styles.perService}>
                {name}
              </th>
            ))}
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {usage.days.toReversed().map(({ day, costUsd, byService }) => (
            <tr key={day}>
              <th scope="row">{formatLongDay(day)}</th>
              {SERVICES.map(({ service }) => (
                <td key={service} className={styles.perService}>
                  {formatDollars(byService[service] ?? 0)}
                </td>
              ))}
              <td>{formatDollars(costUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
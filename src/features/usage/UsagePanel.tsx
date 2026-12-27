import { useQuery } from "@tanstack/react-query";
import { Building2, OctagonX, RefreshCw, TriangleAlert } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { DailyCostChart } from "./DailyCostChart";
import { formatDollars, formatLongDay, formatMonth, formatPercent, formatResetDate, pace, SERVICES, usageState } from "./format";
import { aiUsageQuery, type MonthlyAiUsage } from "./use-ai-usage";
import styles from "./Usage.module.scss";

const clock = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });

// 7.6 : ce que l'entreprise a dépensé en IA ce mois-ci, et ce qu'il lui reste.
export function UsagePanel({ tenantName }: { tenantName: string })  {
  const { data: usage, isError, error, isFetching, dataUpdatedAt, refetch } = useQuery(aiUsageQuery);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <div className={styles.title}>
            <span className={styles.tenant}>
              <Building2 size={16} aria-hidden="true" /> {tenantName}
            </span>
          </div>
          <p className={styles.muted}>Dépenses d'IA{usage && `, ${formatMonth(usage.month)}`}</p>
        </div>
        {usage && (
          <p className={styles.updated}>
            Mis à jour à {clock.format(dataUpdatedAt)}
            <button type="button" onClick={() => refetch()} disabled={isFetching} aria-label="Actualiser" title="Actualiser">
              <RefreshCw size={15} aria-hidden="true" />
            </button>
          </p>
        )}
      </header>

      {isError && <ErrorPanel error={error} onRetry={() => refetch()} />}
      {usage ? <Usage usage={usage} /> : !isError && <div className={styles.skeleton} role="status" aria-label="Chargement" />}
    </div>
  );
}

function Usage({ usage }: { usage: MonthlyAiUsage }) {
  const { month, spentUsd, budgetUsd, limitUsd } = usage;
  const { perDay, endOfMonth } = pace(usage);

  return (
    <>
      <BudgetNotice usage={usage} />

      <section className={styles.card} aria-labelledby="usage-budget">
        <h2 id="usage-budget">Limites mensuelles</h2>
        <LimitRow name="Budget" detail={`Remise à zéro le ${formatResetDate(month)}`} spent={spentUsd} max={budgetUsd} full="warning" />
        <LimitRow name="Plafond de sécurité" detail="Au-delà, l'IA est suspendue" spent={spentUsd} max={limitUsd} full="danger" />
      </section>

      <section className={styles.card} aria-labelledby="usage-costs">
        <h2 id="usage-costs">Dépenses du mois</h2>
        <dl className={styles.figures}>
          <div>
            <dt>Total</dt>
            <dd>{formatDollars(spentUsd)}</dd>
          </div>
          <div>
            <dt>Moyenne par jour</dt>
            <dd>{formatDollars(perDay)}</dd>
          </div>
          <div>
            <dt>Projection fin de mois</dt>
            <dd>{formatDollars(endOfMonth)}</dd>
          </div>
        </dl>
        {usage.days.length === 0 ? (
          <p className={styles.empty}>Aucune dépense ce mois-ci. Le graphique apparaîtra à la première question posée.</p>
        ) : (
          <>
            <DailyCostChart usage={usage} />
            <DaysTable usage={usage} />
          </>
        )}
      </section>

      {usage.services.length > 0 && (
        <section className={styles.card} aria-labelledby="usage-services">
          <h2 id="usage-services">Répartition par service</h2>
          <ServicesTable usage={usage} />
        </section>
      )}

      <p className={styles.note}>Montants estimés d'après les tarifs publics des fournisseurs. Journées en heure UTC.</p>
    </>
  );
}

// Rien à signaler, rien à afficher : un message permanent finit par ne plus être lu.
function BudgetNotice({ usage }: { usage: MonthlyAiUsage }) {
  const state = usageState(usage);
  if (state === "ok") return null;
  const reset = formatResetDate(usage.month);
  return (
    <div className={styles.notice} data-state={state} role="status">
      {state === "blocked" ? <OctagonX size={18} aria-hidden="true" /> : <TriangleAlert size={18} aria-hidden="true" />}
      <p>
        <strong>{state === "blocked" ? "IA suspendue" : "Budget dépassé"}</strong>
        {state === "blocked"
          ? `Le plafond de sécurité est atteint. Le service reprendra le ${reset}.`
          : `L'IA reste disponible jusqu'au plafond de ${formatDollars(usage.limitUsd)}.`}
      </p>
    </div>
  );
}

interface LimitRowProps {
  name: string;
  detail: string;
  spent: number;
  max: number;
  full: "warning" | "danger"; // la couleur de la barre quand la limite est atteinte
}

function LimitRow({ name, detail, spent, max, full }: LimitRowProps) {
  const share = spent / max;
  return (
    <div className={styles.limit}>
      <div>
        <strong>{name}</strong>
        <small>{detail}</small>
      </div>
      <div
        className={styles.meter}
        role="meter"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(spent, max)}
        aria-valuetext={`${formatDollars(spent)} sur ${formatDollars(max)}`}
      >
        {spent > 0 && <span data-full={share >= 1 ? full : undefined} style={{ width: `${Math.min(100, share * 100)}%` }} />}
      </div>
      <div className={styles.amount}>
        {formatPercent(share)} utilisé
        <small>
          {formatDollars(spent)} sur {formatDollars(max)}
        </small>
      </div>
    </div>
  );
}

function ServicesTable({ usage }: { usage: MonthlyAiUsage }) {
  const total = usage.services.reduce((sum, s) => sum + s.costUsd, 0);
  const label = (service: string) => SERVICES.find((s) => s.service === service);
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Service</th>
          <th scope="col">Appels</th>
          <th scope="col">Part</th>
          <th scope="col">Coût</th>
        </tr>
      </thead>
      <tbody>
        {usage.services.map(({ service, calls, costUsd }) => (
          <tr key={service}>
            <th scope="row">
              {label(service)?.name ?? service}
              <small>{label(service)?.detail}</small>
            </th>
            <td>{calls.toLocaleString("fr-FR")}</td>
            <td>{((costUsd / (total || 1)) * 100).toFixed(0)}&nbsp;%</td>
            <td>{formatDollars(costUsd)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Les chiffres du graphique en texte : au clavier, avec un lecteur d'écran, ou pour les copier.
function DaysTable({ usage }: { usage: MonthlyAiUsage }) {
  return (
    <details>
      <summary>Détail par jour</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Jour</th>
            {SERVICES.map(({ service, name }) => (
              <th key={service} scope="col">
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
                <td key={service}>{formatDollars(byService[service] ?? 0)}</td>
              ))}
              <td>{formatDollars(costUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
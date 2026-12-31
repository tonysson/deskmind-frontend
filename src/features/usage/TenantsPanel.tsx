import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, OctagonX, TriangleAlert } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Skeleton } from "../../components/Skeleton";
import { useCountUp } from "../../lib/use-count-up";
import { formatDollars, formatMonth, formatPercent, usageState } from "./format";
import { tenantsQuery, type TenantSpending, type TenantsOverview } from "./use-tenants";
import styles from "./TenantsPanel.module.scss";

// L'écran de l'équipe DeskMind. Quel client dépense, et lequel faut-il appeler ?
export function TenantsPanel() {
  const { data, isError, error, refetch } = useQuery(tenantsQuery);

  return (
    <>
      <h1 className={styles.title}>Clients</h1>
      <p className={styles.muted}>Choisis un client pour gérer ses accès.</p>
      {isError && <ErrorPanel error={error} onRetry={() => refetch()} />}
      {data ? <Overview {...data} /> : !isError && <Skeleton label="Chargement des clients…" rows={8} />}
    </>
  );
}

function Overview({ month, tenants }: TenantsOverview) {
  const spent = useCountUp(tenants.reduce((sum, tenant) => sum + tenant.spentUsd, 0));

  return (
    <>
      <p className={styles.total}>
        <strong>{formatDollars(spent)}</strong> dépensés en IA, {formatMonth(month)}
      </p>
      {tenants.length === 0 ? (
        <p className={styles.muted}>Aucun client pour l'instant.</p>
      ) : (
        <ul className={styles.list}>
          {tenants.map((tenant, i) => (
            // Les premières lignes arrivent l'une après l'autre. Au-delà de 8, on n'attend plus.
            <li key={tenant.tenantId} style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
              <TenantRow tenant={tenant} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// TOUTE la ligne est un lien : sur un téléphone, on ne vise pas un mot.
function TenantRow({ tenant }: { tenant: TenantSpending }) {
  const { tenantId, name, spentUsd, budgetUsd } = tenant;
  const state = usageState(tenant);
  const share = spentUsd / budgetUsd;

  return (
    <Link to="/clients/$tenantId" params={{ tenantId }} className={styles.client} data-state={state}>
      <span className={styles.initial} aria-hidden="true">
        {name.charAt(0).toUpperCase()}
      </span>
      <span className={styles.name}>
        <b>{name}</b>
        {/* « Normal » n'est pas affiché : seuls les clients à appeler attirent l'œil. Une icône ET un mot, jamais la couleur seule. */}
        {state !== "ok" && (
          <span className={styles.alert}>
            {state === "blocked" ? <OctagonX size={14} aria-hidden="true" /> : <TriangleAlert size={14} aria-hidden="true" />}
            {state === "blocked" ? "IA suspendue" : "Budget dépassé"}
          </span>
        )}
      </span>
      <span className={styles.price}>
        <b>{formatDollars(spentUsd)}</b>
        <span>sur {formatDollars(budgetUsd)}</span>
      </span>
      <ChevronRight size={18} className={styles.chevron} aria-hidden="true" />
      <span className={styles.usage}>
        <span className={styles.bar} aria-hidden="true">
          <span style={{ width: `${Math.min(100, share * 100)}%` }} />
        </span>
        {formatPercent(share)}
      </span>
    </Link>
  );
}
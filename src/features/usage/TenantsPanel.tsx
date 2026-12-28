import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ErrorPanel } from "../../components/ErrorPanel";
import { formatDollars, formatMonth, formatPercent, usageState, type UsageState } from "./format";
import { tenantsQuery, type TenantsOverview } from "./use-tenants";
import styles from "./Usage.module.scss";
import t from "./TenantsPanel.module.scss";

const STATE: Record<UsageState, string> = { ok: "Normal", reached: "Budget dépassé", blocked: "IA suspendue" };

// 8.3b : l'écran de l'équipe DeskMind. Quel client dépense, et lequel faut-il appeler ?
export function TenantsPanel() {
  const { data, isError, error, refetch } = useQuery(tenantsQuery);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Clients</h1>
          <p className={styles.muted}>Dépenses d'IA{data && `, ${formatMonth(data.month)}`}</p>
        </div>
      </header>
      {isError && <ErrorPanel error={error} onRetry={() => refetch()} />}
      {data ? <Overview {...data} /> : !isError && <div className={styles.skeleton} role="status" aria-label="Chargement" />}
    </div>
  );
}

function Overview({ tenants }: TenantsOverview) {
  const spent = tenants.reduce((sum, tenant) => sum + tenant.spentUsd, 0);
  const toWatch = tenants.filter((tenant) => usageState(tenant) !== "ok").length;

  return (
    <section className={styles.card} aria-label="Dépenses par client">
      <dl className={styles.figures}>
        <div>
          <dt>Total du mois</dt>
          <dd>{formatDollars(spent)}</dd>
        </div>
        <div>
          <dt>Clients</dt>
          <dd>{tenants.length}</dd>
        </div>
        <div>
          <dt>Budgets dépassés</dt>
          <dd>{toWatch}</dd>
        </div>
      </dl>
      <table>
        <thead>
          <tr>
            <th scope="col">Client</th>
            <th scope="col">Dépensé</th>
            <th scope="col">Budget</th>
            <th scope="col">Utilisé</th>
            <th scope="col">État</th>
          </tr>
        </thead>
        <tbody>
          {tenants.map((tenant) => {
            const state = usageState(tenant);
            return (
              <tr key={tenant.tenantId}>
                <th scope="row">
                  {/* 8.5g : vers les personnes de ce client */}
                  <Link to="/clients/$tenantId" params={{ tenantId: tenant.tenantId }} className={t.client}>
                    {tenant.name}
                    <small>Gérer les accès</small>
                  </Link>
                </th>
                <td>{formatDollars(tenant.spentUsd)}</td>
                <td>{formatDollars(tenant.budgetUsd)}</td>
                <td>{formatPercent(tenant.spentUsd / tenant.budgetUsd)}</td>
                <td>
                  <span className={t.state} data-state={state}>
                    {STATE[state]}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

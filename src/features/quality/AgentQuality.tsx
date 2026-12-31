import { useQuery } from "@tanstack/react-query";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Skeleton } from "../../components/Skeleton";
import { FlaggedAgentAnswers } from "./FlaggedAgentAnswers";
import { agentQualityQuery, type WeeklyQuality } from "./use-agent-quality";
import styles from "./AgentQuality.module.scss";

const MIN_RATINGS = 5; // en dessous, un seul avis change tout : on ne montre pas de pourcentage

// timeZone UTC : « 2026-12-28 » est minuit UTC. Sans elle, un navigateur à New York afficherait le 27.
const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

// 9.5c : l'agent répond-il moins bien qu'avant ? Une ligne par semaine, la plus récente en haut.
export function AgentQuality() {
  const { data: weeks, isError, error, refetch } = useQuery(agentQualityQuery);

  return (
    <>
      <h1 className={styles.title}>Qualité des réponses</h1>
      <p className={styles.muted}>Ce que l'équipe pense des réponses de l'agent IA, semaine par semaine.</p>

      {isError ? (
        <ErrorPanel error={error} onRetry={() => refetch()} />
      ) : !weeks ? (
        <Skeleton label="Chargement des semaines…" rows={6} />
      ) : weeks.length === 0 ? (
        <p className={styles.muted}>Aucune réponse pour l'instant. Ouvre un ticket et clique sur « Assister ».</p>
      ) : (
        <ul className={styles.weeks}>
          {weeks.map((week) => (
            <Week key={week.week} {...week} />
          ))}
        </ul>
      )}
      <p className={styles.note}>Les réponses sont gardées 30 jours. La semaine la plus ancienne est donc incomplète.</p>
      <FlaggedAgentAnswers /> {/* 9.5c-3 */}
    </>
  );
}

function Week({ week, answers, up, down }: WeeklyQuality) {
  const rated = up + down;
  const percent = rated >= MIN_RATINGS ? Math.round((up / rated) * 100) : null;
  return (
    <li>
      <div className={styles.line}>
        <h2>Semaine du {day.format(new Date(week))}</h2>
        {percent === null ? <span className={styles.muted}>Pas assez d'avis</span> : <strong>{percent}&nbsp;% de 👍</strong>}
      </div>
      {/* La barre est décorative : le pourcentage est déjà écrit au-dessus. */}
      <div className={styles.bar} aria-hidden="true">
        {percent !== null && percent > 0 && <span style={{ width: `${percent}%` }} />}
      </div>
      <p className={styles.muted}>
        {up} 👍 · {down} 👎 · {plural(answers - rated, "réponse")} sans avis
      </p>
    </li>
  );
}
import { Clock, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import type { KnowledgeDocument } from "./types";
import styles from "./IndexingNotice.module.scss";

// Au-delà, l'attente n'est plus normale. En file : le worker prend une tâche en une seconde quand il est libre.
// En cours : pg-boss abandonne une tentative après 5 minutes, puis la relance.
const NORMAL_WAIT_MS = { queued: 60_000, processing: 6 * 60_000 };

// Ce que fait le document en attendant le worker. Et si le worker ne répond pas, on le DIT :
// un chargement sans fin laisse croire que tout va bien.
export function IndexingNotice({ doc }: { doc: KnowledgeDocument }) {
  const waited = useNow() - Date.parse(doc.updatedAt);
  const late = waited > (doc.status === "queued" ? NORMAL_WAIT_MS.queued : NORMAL_WAIT_MS.processing);
  const published = doc.publication === "published";

  return (
    <div className={`${styles.notice} ${late ? styles.late : ""}`} role="status">
      {late ? <Clock size={20} aria-hidden="true" /> : <RefreshCw size={20} className={styles.turning} aria-hidden="true" />}
      <div>
        <strong>{late ? "L'indexation prend plus de temps que prévu" : published ? "Publié, mise en service en cours" : "Indexation en cours"}</strong>
        <p>
          {late && "Le service d'indexation est peut-être arrêté ou très occupé. Ta demande est gardée : elle reprendra toute seule. "}
          {published ? "Les réponses utiliseront ce document dès que ce sera fini." : "Le contenu s'affichera ici dès que ce sera fini."}
        </p>
      </div>
    </div>
  );
}

// L'heure, relue toutes les 5 secondes. Sans elle, la page ne se redessine pas : le document, lui, ne change pas.
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
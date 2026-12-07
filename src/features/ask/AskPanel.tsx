import { useState, type FormEvent } from "react";
import { AskAnswer } from "./AskAnswer";
import type { AskRequest, AskScope } from "./types";
import styles from "./Ask.module.scss";

// Mêmes limites que le backend (zod) : on évite un aller-retour pour un 400 prévisible.
const MIN = 3;
const MAX = 1000;

export function AskPanel() {
  const [question, setQuestion] = useState("");
  const [scope, setScope] = useState<AskScope>("all");
  const [history, setHistory] = useState<AskRequest[]>([]); // état d'INTERFACE : les questions posées
  const trimmed = question.trim();
  const valid = trimmed.length >= MIN && trimmed.length <= MAX;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid) return;
    const request: AskRequest = { id: crypto.randomUUID(), question: trimmed, scope };
    setHistory((list) => [...list, request]); // AskAnswer s'affiche et lance l'appel
    setQuestion("");
  }

  return (
    <section>
      <form className={styles.form} onSubmit={submit}>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            // Entrée envoie, Maj+Entrée va à la ligne (comme dans une messagerie).
            if (e.key === "Enter" && !e.shiftKey) submit(e);
          }}
          placeholder="Pose une question sur la documentation… (Entrée pour envoyer)"
          maxLength={MAX}
          rows={3}
        />
        <div className={styles.formRow}>
          <label>
            <input type="checkbox" checked={scope === "public"} onChange={(e) => setScope(e.target.checked ? "public" : "all")} />
            Réponse à transmettre au client (sources publiques uniquement)
          </label>
          <button type="submit" disabled={!valid}>
            Demander
          </button>
        </div>
      </form>

      {history.length === 0 ? (
        <p className={styles.empty}>Exemple : « J'ai été prélevé deux fois, sous quel délai suis-je remboursé ? »</p>
      ) : (
        // La plus récente en haut.
        [...history].reverse().map((request) => <AskAnswer key={request.id} request={request} />)
      )}
    </section>
  );
}
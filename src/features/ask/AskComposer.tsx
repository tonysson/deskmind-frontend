import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUp, Square } from "lucide-react";
import { FieldError } from "../../components/FieldError";
import { askFormSchema, QUESTION_MAX, type AskFormInput } from "./ask-schema";
import { useAskSession } from "./ask-session";
import { currentConversationId, stopAnswer, useIsAnswering } from "./use-ask-stream";
import styles from "./Ask.module.scss";

const defaultValues: AskFormInput = { question: "", publicOnly: false };

// 5.9c-3 : le champ de saisie, sorti d'AskPanel. AskPanel s'occupe de la mise en page, lui de la question.
export function AskComposer({ continuing }: { continuing: boolean }) {
  // L'historique vient du shell (il survit au changement de page) ; le brouillon du formulaire reste local.
  const { history, opened, ask } = useAskSession();
  const queryClient = useQueryClient();
  const answering = useIsAnswering();

  const form = useForm({
    defaultValues,
    // Le schéma zod est passé TEL QUEL (Standard Schema) : pas d'adaptateur.
    // onChange : revalide à chaque frappe, pour que l'erreur DISPARAISSE dès que c'est corrigé.
    validators: { onChange: askFormSchema },
    onSubmit: ({ value, formApi }) => {
      if (answering) return; // 5.9b : touche Entrée pendant une réponse. Le texte tapé reste dans le champ.
      // TanStack Form valide, mais nous donne la valeur BRUTE (non nettoyée).
      // On repasse par zod pour obtenir la sortie : question sans espaces autour.
      const { question, publicOnly } = askFormSchema.parse(value);
      ask({
        id: crypto.randomUUID(),
        question,
        scope: publicOnly ? "public" : "all",
        conversationId: currentConversationId(queryClient, history) ?? opened?.conversationId, // 5.9c : on continue celle qu'on a rouverte
      });
      formApi.reset();
    },
  });

  // useStore : le composant se réaffiche quand CETTE valeur change (lire form.state ne s'abonne à rien).
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0);
  const length = useStore(form.store, (state) => state.values.question.length);

  return (
    <div className={styles.composer}>
      <form
        className={styles.form}
        noValidate // nos messages, pas les bulles du navigateur
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="question">
          {(field) => {
            // On ne crie pas pendant la frappe : l'erreur s'affiche après un envoi, ou après la sortie d'un champ rempli.
            const show = submitted || (field.state.meta.isBlurred && field.state.value !== "");
            const invalid = show && !field.state.meta.isValid;
            return (
              <>
                <label htmlFor={field.name} className="visually-hidden">
                  Ta question
                </label>
                <textarea
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  onKeyDown={(e) => {
                    // Entrée envoie, Maj+Entrée va à la ligne (comme dans une messagerie).
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void form.handleSubmit();
                    }
                  }}
                  aria-invalid={invalid}
                  aria-describedby={`${field.name}-error ${field.name}-count`}
                  placeholder={continuing ? "Répondre…" : "Pose une question sur la documentation…"}
                  enterKeyHint="send" // le clavier du téléphone affiche « Envoyer » à la place de « Retour »
                  rows={1}
                />
                <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} show={show} />
              </>
            );
          }}
        </form.Field>

        <div className={styles.formRow}>
          <form.Field name="publicOnly">
            {(field) => (
              <label>
                <input type="checkbox" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} />
                Pour le client (sources publiques)
              </label>
            )}
          </form.Field>
          <span id="question-count" className={styles.counter}>
            {length} / {QUESTION_MAX}
          </span>
          {/* Une seule place pour deux boutons : envoyer, ou arrêter la réponse qui s'écrit.
              key : deux boutons distincts pour React. Sans elle, un double-clic sur « Demander » arrêterait la réponse. */}
          {answering ? (
            <button key="stop" type="button" onClick={() => stopAnswer(queryClient)} aria-label="Arrêter">
              <span>Arrêter</span> <Square size={12} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <button key="send" type="submit" aria-label="Demander">
              <span>Demander</span> <ArrowUp size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
      {continuing && <p className={styles.disclaimer}>DeskMind peut se tromper. Vérifie les sources.</p>}
    </div>
  );
}
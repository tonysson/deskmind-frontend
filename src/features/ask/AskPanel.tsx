import { useForm, useStore } from "@tanstack/react-form";
import { FieldError } from "../../components/FieldError";
import { AskAnswer } from "./AskAnswer";
import { askFormSchema, QUESTION_MAX, type AskFormInput } from "./ask-schema";
import { useAskSession } from "./ask-session";
import styles from "./Ask.module.scss";

const defaultValues: AskFormInput = { question: "", publicOnly: false };

export function AskPanel() {
  // L'historique vient du shell (il survit au changement de page) ; le brouillon du formulaire reste local.
  const { history, ask } = useAskSession();

  const form = useForm({
    defaultValues,
    // Le schéma zod est passé TEL QUEL (Standard Schema) : pas d'adaptateur.
    // onChange : revalide à chaque frappe, pour que l'erreur DISPARAISSE dès que c'est corrigé.
    validators: { onChange: askFormSchema },
    onSubmit: ({ value, formApi }) => {
      // TanStack Form valide, mais nous donne la valeur BRUTE (non nettoyée).
      // On repasse par zod pour obtenir la sortie : question sans espaces autour.
      const { question, publicOnly } = askFormSchema.parse(value);
      ask({ id: crypto.randomUUID(), question, scope: publicOnly ? "public" : "all" });
      formApi.reset();
    },
  });

  // useStore : le composant se réaffiche quand CETTE valeur change (lire form.state ne s'abonne à rien).
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0);

  return (
    <section>
      <h1 className={styles.title}>Poser une question</h1>
      <p className={styles.lead}>Réponses tirées de la documentation, avec leurs sources.</p>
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
            // On ne crie pas pendant la frappe : l'erreur s'affiche après la sortie du champ ou un envoi.
            const show = field.state.meta.isBlurred || submitted;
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
                  placeholder="Pose une question sur la documentation… (Entrée pour envoyer)"
                  rows={3}
                />
                <div className={styles.fieldInfo}>
                  <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} show={show} />
                  <span id={`${field.name}-count`} className={styles.counter}>
                    {field.state.value.length} / {QUESTION_MAX}
                  </span>
                </div>
              </>
            );
          }}
        </form.Field>

        <div className={styles.formRow}>
          <form.Field name="publicOnly">
            {(field) => (
              <label>
                <input type="checkbox" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} />
                Réponse à transmettre au client (sources publiques uniquement)
              </label>
            )}
          </form.Field>
          {/* Le bouton reste ACTIF : un bouton grisé n'explique pas pourquoi. Cliquer montre l'erreur. */}
          <button type="submit">Demander</button>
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

import { useForm, useStore } from "@tanstack/react-form";
import { FieldError } from "../../components/FieldError";
import { describeError } from "../../lib/describe-error";
import { inviteSchema, MEMBER_ROLES, ROLE_LABEL, type InviteInput, type MemberRole } from "./invite-schema";
import { useInviteMember } from "./use-members";
import styles from "./Members.module.scss";

const emptyInvite: InviteInput = { email: "", role: "agent" };

// 8.5g : ouvrir l'accès d'une personne. Une adresse et un rôle : le client est celui de la page.
export function InviteForm({ tenantId }: { tenantId: string }) {
  const invite = useInviteMember(tenantId);
  const form = useForm({
    defaultValues: emptyInvite,
    validators: { onChange: inviteSchema },
    onSubmit: async ({ value, formApi }) => {
      try {
        await invite.mutateAsync(inviteSchema.parse(value));
        formApi.reset();
      } catch {
        // L'erreur est affichée sous le formulaire (invite.error), et la saisie reste en place.
      }
    },
  });
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0);

  return (
    <form
      className={styles.invite}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="email">
        {(field) => {
          const show = submitted && !field.state.meta.isValid;
          return (
            <div className={styles.email}>
              <label htmlFor="invite-email">Adresse e-mail</label>
              <input
                id="invite-email"
                type="email"
                autoComplete="off"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={show}
                aria-describedby="invite-email-error"
              />
              <FieldError id="invite-email-error" errors={field.state.meta.errors} show={show} />
            </div>
          );
        }}
      </form.Field>
      <form.Field name="role">
        {(field) => (
          <div>
            <label htmlFor="invite-role">Rôle</label>
            <select id="invite-role" value={field.state.value} onChange={(e) => field.handleChange(e.target.value as MemberRole)}>
              {MEMBER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </select>
          </div>
        )}
      </form.Field>
      <button type="submit" className="button-primary" disabled={invite.isPending}>
        {invite.isPending ? "Invitation…" : "Inviter"}
      </button>
      <p className={invite.isError ? styles.error : styles.done} role={invite.isError ? "alert" : "status"}>
        {invite.isError && describeError(invite.error).detail}
        {invite.isSuccess && `Accès ouvert pour ${invite.data.email}. Aucun e-mail n'est envoyé : pense à prévenir cette personne.`}
      </p>
    </form>
  );
}
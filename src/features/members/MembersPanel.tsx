import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { describeError } from "../../lib/describe-error";
import { formatDateTime } from "../../lib/format-date";
import { ROLE_LABEL } from "./invite-schema";
import { InviteForm } from "./InviteForm";
import { membersQuery, useRemoveMember, type Member } from "./use-members";
import styles from "./Members.module.scss";

// 8.5g : un client, vu par l'équipe DeskMind. Qui a accès, et depuis quand ?
export function MembersPanel({ tenantId }: { tenantId: string }) {
  const { data, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(membersQuery(tenantId));
  const members = data?.pages.flatMap((page) => page.items) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  return (
    <div className={styles.page}>
      <Link to="/clients" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> Clients
      </Link>
      {isError && !data && <ErrorPanel error={error} onRetry={() => refetch()} />}
      {data && (
        <>
          <h1>{data.pages[0]?.tenantName}</h1>
          <section className={styles.card} aria-labelledby="invite-title">
            <h2 id="invite-title">Inviter une personne</h2>
            <InviteForm tenantId={tenantId} />
          </section>
          <section className={styles.card} aria-labelledby="members-title">
            <h2 id="members-title">
              Utilisateurs <span className={styles.muted}>{total}</span>
            </h2>
            {total === 0 ? (
              <p className={styles.muted}>Personne n'a encore accès. Commence par inviter un administrateur.</p>
            ) : (
              <ul className={styles.members}>
                {members.map((member) => (
                  <MemberRow key={member.id} member={member} tenantId={tenantId} />
                ))}
              </ul>
            )}
            {hasNextPage && (
              <button type="button" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
                {isFetchingNextPage ? "Chargement…" : `Charger plus (${members.length} sur ${total})`}
              </button>
            )}
          </section>
        </>
      )}
      {!data && !isError && <p className={styles.muted}>Chargement…</p>}
    </div>
  );
}

function MemberRow({ member, tenantId }: { member: Member; tenantId: string }) {
  const remove = useRemoveMember(tenantId);
  const [confirming, setConfirming] = useState(false); // en DEUX clics, comme la suppression d'un document (5.2c)

  return (
    <li>
      <div className={styles.person}>
        <strong>{member.email}</strong>
        <span className={styles.muted}>
          {ROLE_LABEL[member.role]} · {member.connected ? "accès ouvert" : "jamais connecté, accès ouvert"} le {formatDateTime(member.invitedAt)}
        </span>
      </div>
      {confirming ? (
        <div className={styles.confirm} role="group" aria-label={`Confirmer le retrait de ${member.email}`}>
          <button type="button" className={styles.danger} disabled={remove.isPending} onClick={() => remove.mutate(member.id)}>
            {remove.isPending ? "Retrait…" : "Oui, retirer l'accès"}
          </button>
          <button type="button" disabled={remove.isPending} onClick={() => setConfirming(false)}>
            Annuler
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} aria-label={`Retirer l'accès de ${member.email}`}>
          Retirer
        </button>
      )}
      {remove.isError && (
        <p className={styles.error} role="alert">
          {describeError(remove.error).detail}
        </p>
      )}
    </li>
  );
}
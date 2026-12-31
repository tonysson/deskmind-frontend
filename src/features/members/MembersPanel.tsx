import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Skeleton } from "../../components/Skeleton";
import { describeError } from "../../lib/describe-error";
import { ROLE_LABEL } from "./invite-schema";
import { InviteForm } from "./InviteForm";
import { membersQuery, useRemoveMember, type Member } from "./use-members";
import styles from "./Members.module.scss";

// Un client, vu par l'équipe DeskMind. Qui a accès, et depuis quand ?
export function MembersPanel({ tenantId }: { tenantId: string }) {
  const { data, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(membersQuery(tenantId));
  const members = data?.pages.flatMap((page) => page.items) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  return (
    <>
      <Link to="/clients" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> Clients
      </Link>
      {isError && !data && <ErrorPanel error={error} onRetry={() => refetch()} />}
      {!data && !isError && <Skeleton label="Chargement des accès…" rows={8} />}
      {data && (
        <>
          <h1 className={styles.title}>{data.pages[0]?.tenantName}</h1>
          <p className={styles.muted}>
            {total === 0 ? "Personne n'a encore accès. Commence par inviter un administrateur." : `${total} ${total > 1 ? "personnes ont" : "personne a"} accès`}
          </p>

          {/* On vient surtout voir QUI a accès : le formulaire est replié, sauf s'il n'y a encore personne. */}
          <details className={styles.inviteBox} open={total === 0 || undefined}>
            <summary>
              <UserPlus size={18} aria-hidden="true" /> Inviter une personne
            </summary>
            <InviteForm tenantId={tenantId} />
          </details>

          {total > 0 && (
            <ul className={styles.members} aria-label="Personnes qui ont accès">
              {members.map((member) => (
                <MemberRow key={member.id} member={member} tenantId={tenantId} />
              ))}
            </ul>
          )}
          {hasNextPage && (
            <button type="button" className={styles.more} onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
              {isFetchingNextPage ? "Chargement…" : `Charger plus (${members.length} sur ${total})`}
            </button>
          )}
        </>
      )}
    </>
  );
}

const LEAVE_MS = 400; // la durée de .leaving dans Members.module.scss

function MemberRow({ member, tenantId }: { member: Member; tenantId: string }) {
  const [confirming, setConfirming] = useState(false); // en DEUX clics, comme la suppression d'un document
  const [leaving, setLeaving] = useState(false);
  const remove = useRemoveMember(tenantId, () => {
    setLeaving(true);
    return new Promise((resolve) => setTimeout(resolve, LEAVE_MS));
  });

  const [user, domain] = member.email.split("@");

  return (
    <li className={leaving ? styles.leaving : undefined}>
      <span className={styles.initial} aria-hidden="true">
        {member.email.charAt(0).toUpperCase()}
      </span>
      <div className={styles.person}>
        {/* <wbr> : si l'adresse est trop longue pour la ligne, on coupe d'abord avant le « @ ». */}
        <strong>
          {user}
          <wbr />@{domain}
        </strong>
        <span className={styles.role}>{ROLE_LABEL[member.role]}</span>
        <span className={styles.since}>
          {/* Le seul état à surveiller : une personne invitée qui n'est jamais venue. */}
          {!member.connected && <b>Jamais connecté</b>}
          Accès ouvert le {new Date(member.invitedAt).toLocaleDateString("fr-FR")}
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
        <button
          type="button"
          className={styles.remove}
          onClick={() => setConfirming(true)}
          aria-label={`Retirer l'accès de ${member.email}`}
          title="Retirer l'accès"
        >
          <UserMinus size={18} aria-hidden="true" />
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
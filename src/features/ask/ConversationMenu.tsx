import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Ellipsis, Trash2 } from "lucide-react";
import { useRef } from "react";
import { createPortal } from "react-dom";
import { describeError } from "../../lib/describe-error";
import { useDeleteConversation, type ConversationSummary } from "./use-conversations";
import styles from "./Conversations.module.scss";

interface Props {
  conversation: ConversationSummary;
  disabled: boolean;
  container: HTMLElement | null; // où poser le menu : DANS le panneau, sinon il passerait derrière lui
  onDeleted: () => void;
}

// 5.9c-4 : le « ⋯ » d'une conversation. Radix s'occupe du menu (position, clavier, Échap, clic ailleurs),
// et <dialog> de la confirmation : c'est le navigateur qui bloque le reste de la page.
export function ConversationMenu({ conversation, disabled, container, onDeleted }: Props) {
  const remove = useDeleteConversation(onDeleted);
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger className={styles.menuButton} disabled={disabled} aria-label={`Actions : ${conversation.title}`}>
          <Ellipsis size={16} aria-hidden="true" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal container={container}>
          <DropdownMenu.Content className={styles.menu} align="start" sideOffset={4} collisionPadding={8}>
            {/* Les prochaines actions (Renommer…) seront d'autres Item, au-dessus. */}
            <DropdownMenu.Item
              className={styles.menuDanger}
              onSelect={() => {
                remove.reset(); // l'erreur d'un essai précédent ne doit pas réapparaître
                dialog.current?.showModal();
              }}
            >
              <Trash2 size={15} aria-hidden="true" /> Supprimer
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {/* Un portail, comme le menu : sinon la fenêtre prendrait les styles de la liste. */}
      {createPortal(
        <dialog ref={dialog} className={styles.dialog} aria-labelledby={`delete-${conversation.id}`}>
          <h2 id={`delete-${conversation.id}`}>Supprimer cette conversation ?</h2>
          <p>« {conversation.title} » et toutes ses réponses seront effacées. On ne peut pas revenir en arrière.</p>
          {remove.error && (
            <p className={styles.error} role="alert">
              {describeError(remove.error).detail}
            </p>
          )}
          <div className={styles.dialogActions}>
            {/* Le 1er bouton reçoit le focus à l'ouverture : la touche Entrée n'efface donc rien par accident. */}
            <button type="button" onClick={() => dialog.current?.close()}>
              Annuler
            </button>
            <button
              type="button"
              className={styles.danger}
              disabled={remove.isPending}
              onClick={() => remove.mutate(conversation.id)}
            >
              {remove.isPending ? "Suppression…" : "Supprimer"}
            </button>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
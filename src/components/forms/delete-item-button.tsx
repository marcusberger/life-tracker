"use client";

import { Trash2 } from "lucide-react";
import { deleteItem } from "@/lib/actions";
import { ITEM_KINDS, type ItemKind } from "@/lib/item-kinds";
import { clearTimerForItem } from "@/lib/timer-store";
import { ConfirmDelete } from "./confirm-delete";
import type { TriggerProps } from "./form-dialog";

/** Identifica o erro interno lançado por `redirect()` nas Server Actions do App Router. */
function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

/** Botão de lixeira com confirmação para excluir livro, jogo ou tópico de estudo. */
export function DeleteItemButton({
  kind,
  itemId,
  itemTitle,
  redirectToList = false,
  size = "icon-sm",
}: {
  kind: ItemKind;
  itemId: string;
  itemTitle: string;
  redirectToList?: boolean;
  size?: TriggerProps["size"];
}) {
  const meta = ITEM_KINDS[kind];

  async function handleDelete() {
    try {
      const result = await deleteItem(kind, itemId, redirectToList);
      if (result.ok) {
        clearTimerForItem(kind, itemId);
      }
      return result;
    } catch (error) {
      if (isRedirectError(error)) {
        clearTimerForItem(kind, itemId);
      }
      throw error;
    }
  }

  return (
    <ConfirmDelete
      action={handleDelete}
      title={`Excluir ${meta.noun}?`}
      description={`"${itemTitle}" e todos os registros de tempo dele serão excluídos. Isso não pode ser desfeito.`}
      trigger={{
        variant: "outline",
        size,
        "aria-label": `Excluir ${itemTitle}`,
        children: <Trash2 />,
      }}
    />
  );
}

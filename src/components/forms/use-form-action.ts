"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { toast } from "sonner";
import { IDLE_STATE, type ActionState } from "@/lib/action-state";

type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Liga um formulário a uma Server Action. Diferente de `<form action>`, não limpa
 * os campos quando o servidor devolve erro de validação.
 */
export function useFormAction(action: FormAction, { onSuccess }: { onSuccess?: () => void } = {}) {
  const [state, dispatch, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result.ok) {
      if (result.message) (result.warning ? toast.warning : toast.success)(result.message);
      onSuccess?.();
    }
    return result;
  }, IDLE_STATE);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  /** Primeira mensagem de erro de um campo */
  const fieldError = (name: string) => (state.ok ? undefined : state.fieldErrors?.[name]?.[0]);
  /**
   * Mensagem geral de erro (ex.: modo de exemplo, falha no banco, item não
   * encontrado). Aparece sempre que houver erro, para que erros em campos sem
   * input visível (ids ocultos) nunca passem calados.
   */
  const formError = !state.ok ? state.message : undefined;

  return { state, pending, onSubmit, fieldError, formError };
}

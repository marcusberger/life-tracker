/** Resultado devolvido pelas Server Actions dos formulários. */
export interface ActionState {
  ok: boolean;
  message?: string;
  /** Sucesso parcial: a mensagem é exibida como aviso */
  warning?: boolean;
  /** Erros por campo (nome do input -> mensagens) */
  fieldErrors?: Record<string, string[] | undefined>;
}

export const IDLE_STATE: ActionState = { ok: false };

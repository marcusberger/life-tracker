import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export interface CurrentUser {
  id: string;
  name: string;
}

/** Cliente Supabase do usuário logado. Redireciona para /login se não houver sessão. */
export async function requireUser(): Promise<{ supabase: SupabaseClient; user: CurrentUser }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name =
    (user.user_metadata?.name as string | undefined) ??
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split("@")[0] ??
    "você";
  return { supabase, user: { id: user.id, name } };
}

const TIMEZONE = process.env.APP_TIMEZONE ?? "America/Sao_Paulo";

/** Data de hoje (YYYY-MM-DD) no fuso do usuário. Só chamar depois de uma leitura dinâmica. */
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());
}

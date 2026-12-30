export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Enquanto as variáveis não estiverem definidas, o app usa dados de exemplo. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

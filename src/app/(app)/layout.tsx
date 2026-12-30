import { BottomNav, Sidebar } from "@/components/app-shell/nav";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { signOut } from "@/app/login/actions";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar signOutAction={isSupabaseConfigured ? signOut : undefined} />
      <main className="flex-1 px-4 pt-6 pb-24 md:px-8 md:pb-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}

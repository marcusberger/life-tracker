import { Suspense } from "react";
import { BottomNav, MobileHeader, Sidebar } from "@/components/app-shell/nav";
import { QuickLogButton } from "@/components/items/quick-log";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { signOut } from "@/app/login/actions";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const signOutAction = isSupabaseConfigured ? signOut : undefined;
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <MobileHeader signOutAction={signOutAction} />
      <Sidebar signOutAction={signOutAction} />
      <main className="flex-1 px-4 pt-5 pb-36 md:px-8 md:pt-6 md:pb-24">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
      <Suspense>
        <QuickLogButton />
      </Suspense>
      <BottomNav />
    </div>
  );
}

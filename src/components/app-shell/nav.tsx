"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { LayoutDashboard, LogOut, Timer } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { CATEGORIES } from "@/lib/categories";

const NAV_ITEMS = [
  { href: "/", label: "Início", icon: LayoutDashboard },
  ...CATEGORIES.map((c) => ({ href: c.href, label: c.label, icon: c.icon })),
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

interface NavLinkProps {
  href: string;
  className: string;
  activeClassName: string;
  children: ReactNode;
}

function ActiveAwareLink({ href, className, activeClassName, children }: NavLinkProps) {
  const pathname = usePathname();
  const active = isActive(pathname, href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(className, active && activeClassName)}
    >
      {children}
    </Link>
  );
}

/**
 * Link de navegação que destaca a página atual. Com Cache Components, a URL só
 * é conhecida em tempo de requisição nas rotas dinâmicas, então o destaque fica
 * num Suspense e o shell estático mostra o link sem destaque.
 */
function NavLink(props: NavLinkProps) {
  return (
    <Suspense
      fallback={
        <Link href={props.href} className={props.className}>
          {props.children}
        </Link>
      }
    >
      <ActiveAwareLink {...props} />
    </Suspense>
  );
}

export function Sidebar({ signOutAction }: { signOutAction?: () => Promise<void> }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-sidebar p-4 md:flex">
      <Link href="/" className="mb-8 flex items-center gap-2 px-2 text-lg font-semibold">
        <Timer className="size-5" />
        Life Tracker
      </Link>
      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <NavLink
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            activeClassName="bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-2 border-t border-sidebar-border pt-3">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs font-medium text-muted-foreground">Tema</span>
          <ThemeToggle />
        </div>
        {signOutAction && (
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <LogOut className="size-4" />
              Sair
            </button>
          </form>
        )}
      </div>
    </aside>
  );
}

export function MobileHeader({ signOutAction }: { signOutAction?: () => Promise<void> }) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/95 px-4 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur md:hidden">
      <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
        <Timer className="size-4" />
        Life Tracker
      </Link>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        {signOutAction && (
          <form action={signOutAction}>
            <button
              type="submit"
              aria-label="Sair"
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        )}
      </div>
    </header>
  );
}

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
        <NavLink
          key={href}
          href={href}
          className="flex flex-col items-center gap-1 py-2 text-[11px] text-muted-foreground"
          activeClassName="font-medium text-foreground"
        >
          <Icon className="size-5" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

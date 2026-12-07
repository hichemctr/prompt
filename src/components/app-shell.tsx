"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Library, LayoutTemplate, LogIn, Settings2, Sparkles, UserCheck, type LucideIcon } from "lucide-react";
import { cx } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { AuthModal } from "./auth-modal";
import { HelpAssistant } from "./help-assistant";

const NAV_ITEMS: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/atelier", label: "Atelier", icon: Sparkles },
  { href: "/bibliotheque", label: "Bibliothèque", icon: Library },
  { href: "/modeles", label: "Modèles", icon: LayoutTemplate },
  { href: "/reglages", label: "Réglages", icon: Settings2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-dvh">
      {/* Navigation latérale flottante sur tablette et ordinateur */}
      <aside className="fixed bottom-4 left-4 top-4 z-40 hidden w-20 flex-col gap-2 rounded-[1.75rem] border border-white/10 bg-zinc-950/60 p-3 shadow-2xl shadow-black/40 backdrop-blur-xl md:flex lg:w-60">
        <div className="mb-3 flex items-center justify-center gap-3 px-1 pt-1 lg:justify-start lg:px-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)]">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="hidden text-[15px] font-semibold text-zinc-50 lg:block">Atelier</span>
        </div>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "group flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-medium transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-sm",
                active
                  ? "bg-white/[0.09] text-[var(--accent)]"
                  : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.4 : 2} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="mt-auto pt-2">
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-2 text-[11px] font-medium text-zinc-200 transition hover:bg-white/[0.08] lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-sm"
          >
            {user ? (
              <UserCheck className="h-5 w-5 shrink-0 text-[var(--accent)]" />
            ) : (
              <LogIn className="h-5 w-5 shrink-0 text-zinc-400" />
            )}
            <span className="truncate">{user ? user.name : "Connexion"}</span>
          </button>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-3xl px-4 pb-36 pt-[max(1.25rem,env(safe-area-inset-top))] md:pb-14 md:pl-32 md:pr-8 md:pt-8 lg:pl-72">
        {children}
      </main>

      {/* Barre flottante en bas sur mobile */}
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-stretch justify-around rounded-[1.5rem] border border-white/10 bg-zinc-950/70 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-semibold transition-all duration-300",
                active ? "bg-white/[0.08] text-[var(--accent)]" : "text-zinc-400 active:bg-white/5",
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <HelpAssistant />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

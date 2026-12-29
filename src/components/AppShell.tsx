"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Flower2,
  Home,
  Settings,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import type { GardenerProfile } from "@/lib/types";

interface AppShellProps {
  profile?: GardenerProfile | null;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: Home },
  { href: "/garden", label: "Garden", icon: Flower2 },
  { href: "/conservatory", label: "Conservatory", icon: BookOpen },
  { href: "/progress", label: "Progress", icon: BarChart3 },
];

export function AppShell({ profile, children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-8">
      <header className="sticky top-0 z-40 border-b border-[#e4e0d2]/85 bg-[#f7f5ee]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <BrandLogo className="w-8 h-8 transition-transform duration-300 group-hover:scale-105" />
            <div className="leading-none">
              <span className="font-serif text-xl font-semibold tracking-tight text-[#1f3026] block">
                Verdant
              </span>
              <span className="text-[10px] font-medium tracking-[0.12em] uppercase text-[#6a7a6f] hidden sm:block">
                Habit Garden
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 bg-[#eae6da]/90 p-1 rounded-full border border-[#dfdacc] shadow-[inset_0_2px_4px_rgba(31,48,38,0.08)]">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    active
                      ? "bg-white text-[#1f3026] shadow-[0_2px_0_#d4cebc,0_6px_12px_rgba(31,48,38,0.08)]"
                      : "text-[#5d6e62] hover:text-[#1f3026]"
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.8} />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {profile && (
              <Link
                href="/progress"
                title={`Level ${profile.level} · ${profile.levelXpCurrent}/${profile.levelXpNext} Sun Dew`}
                className="btn-3d-soft hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full"
              >
                <span className="w-5 h-5 rounded-full bg-[#fbf3dc] border border-[#e8d196] flex items-center justify-center">
                  <Sparkles className="w-3 h-3 text-[#c48814]" />
                </span>
                <span className="text-xs font-semibold text-[#1f3026] tabular-nums">
                  Lv.{profile.level}
                </span>
                <span className="h-3 w-px bg-[#e4e0d2]" />
                <span className="text-xs text-[#5d6e62] tabular-nums">
                  {profile.xp} XP
                </span>
              </Link>
            )}

            <Link
              href="/settings"
              aria-label="Settings"
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                pathname.startsWith("/settings")
                  ? "bg-[#2f6f4e] border-[#2f6f4e] text-white"
                  : "bg-white border-[#e4e0d2] text-[#5d6e62] hover:text-[#1f3026] hover:border-[#cfd8cf]"
              }`}
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#fcfbf7]/95 backdrop-blur-md border-t border-[#e4e0d2] px-2 py-1.5">
        <div className="grid grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                  active ? "text-[#2f6f4e] bg-[#eef5f0]" : "text-[#6b7a70]"
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" strokeWidth={active ? 2.2 : 1.8} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

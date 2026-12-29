"use client";

import { Sparkles, Sprout, Sun, X } from "lucide-react";
import { PlantArtwork } from "./PlantArtwork";

export interface ToastNotice {
  id: string;
  kind: "unlock" | "goal" | "stage" | "level" | "info";
  title: string;
  subtitle: string;
  speciesSlug?: string;
  accentColor?: string;
  secondaryColor?: string;
}

export function CelebrationToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast-in flex items-center gap-3 p-3.5 rounded-2xl border shadow-[0_14px_34px_rgba(31,48,38,0.16)] backdrop-blur-md ${
            t.kind === "goal"
              ? "bg-[#fef6dc]/95 border-[#e7c873] text-[#6d4508]"
              : t.kind === "unlock"
              ? "bg-[#eef6f0]/95 border-[#b3d4bc] text-[#1f4732]"
              : "bg-white/95 border-[#dcd7c7] text-[#1f3026]"
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-white/80 border border-black/5 flex items-center justify-center shrink-0">
            {t.speciesSlug ? (
              <PlantArtwork
                slug={t.speciesSlug}
                stage="blooming"
                accentColor={t.accentColor}
                secondaryColor={t.secondaryColor}
                showSoil={false}
                className="w-9 h-9"
              />
            ) : t.kind === "goal" ? (
              <Sun className="w-5 h-5 text-[#c8860f]" />
            ) : t.kind === "stage" ? (
              <Sprout className="w-5 h-5 text-[#2f6f4e]" />
            ) : (
              <Sparkles className="w-5 h-5 text-[#c8860f]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight">{t.title}</p>
            <p className="text-xs opacity-80 mt-0.5 leading-snug">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="w-6 h-6 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Lock, Plus, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DbSetupNotice } from "@/components/DbSetupNotice";
import { HabitModal } from "@/components/HabitModal";
import { PlantArtwork } from "@/components/PlantArtwork";
import { GROWTH_STAGES } from "@/lib/garden-logic";
import { RARITY_META, type PlantRarity } from "@/lib/plants-catalog";
import type { DashboardPayload, PlantSpecies } from "@/lib/types";

const FILTER_OPTIONS: Array<{ value: "all" | "unlocked" | "locked" | PlantRarity; label: string }> = [
  { value: "all", label: "All species" },
  { value: "unlocked", label: "Unlocked" },
  { value: "locked", label: "Locked" },
  { value: "rare", label: "Rare" },
  { value: "mythic", label: "Mythic" },
];

export default function ConservatoryPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<{ code?: string; message?: string } | null>(null);
  const [filter, setFilter] = useState<"all" | "unlocked" | "locked" | PlantRarity>("all");
  const [previewStage, setPreviewStage] = useState<"seed" | "sprout" | "seedling" | "blooming" | "flourishing">("blooming");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setDbError({ code: json.code, message: json.error });
        setData(null);
        return;
      }
      setDbError(null);
      setData(json as DashboardPayload);
    } catch {
      setDbError({ code: "DB_UNREACHABLE", message: "Could not load conservatory." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const occupiedPlots = useMemo(() => {
    const map = new Map<number, string>();
    for (const h of data?.habits ?? []) {
      if (h.plotIndex !== null) map.set(h.plotIndex, h.id);
    }
    return map;
  }, [data?.habits]);

  const filteredPlants = useMemo(() => {
    const list = data?.plants ?? [];
    if (filter === "all") return list;
    if (filter === "unlocked") return list.filter((p) => p.unlocked);
    if (filter === "locked") return list.filter((p) => !p.unlocked);
    return list.filter((p) => p.rarity === filter);
  }, [data?.plants, filter]);

  const getUnlockLabel = (p: PlantSpecies) => {
    if (p.unlockType === "starter") return "Starter species";
    if (p.unlockType === "streak") return `Reach a ${p.unlockThreshold}-day streak`;
    return `Complete ${p.unlockThreshold} habits total`;
  };

  if (loading) {
    return (
      <AppShell>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-3xl bg-white border border-[#e4e0d2]" />
          ))}
        </div>
      </AppShell>
    );
  }

  if (dbError || !data) {
    return (
      <AppShell>
        <DbSetupNotice code={dbError?.code} message={dbError?.message} onRetry={loadData} />
      </AppShell>
    );
  }

  return (
    <AppShell profile={data.profile}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e7466]">
            Botanical Field Guide
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1f3026] mt-0.5">
            The Conservatory
          </h1>
          <p className="text-sm text-[#5d6e62] mt-1">
            {data.stats.unlockedPlantsCount} of {data.stats.totalPlantsCount} species discovered ·
            Longest streak: <strong className="text-[#1f3026]">{data.stats.longestStreak} days</strong> ·
            Total completions: <strong className="text-[#1f3026]">{data.stats.totalCompletions}</strong>
          </p>
        </div>

        {/* Interactive stage preview toggle */}
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#efece2] border border-[#e2ded0] self-start md:self-auto">
          {GROWTH_STAGES.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setPreviewStage(st.key)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                previewStage === st.key
                  ? "bg-white text-[#1f3026] shadow-xs"
                  : "text-[#637468] hover:text-[#1f3026]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setFilter(opt.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              filter === opt.value
                ? "bg-[#2f6f4e] text-white border-[#2f6f4e]"
                : "bg-white text-[#5d6e62] border-[#e4e0d2] hover:border-[#b9cbbd]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Species grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPlants.map((plant) => {
          const rarity = RARITY_META[plant.rarity];
          return (
            <div key={plant.id} className="plinth-3d">
              <article
                className={`plinth-3d-inner rounded-3xl overflow-hidden flex flex-col h-full ${
                  plant.unlocked
                    ? "card-3d"
                    : "bg-[#f3f2eb] border border-[#dfdcd0] shadow-[0_4px_0_#d8d4c5,0_10px_22px_rgba(31,48,38,0.06)]"
                }`}
              >
                <div
                  className={`relative h-48 flex items-center justify-center border-b ${
                    plant.unlocked
                      ? "bg-gradient-to-b from-[#eef5ec] via-[#e4efe0] to-[#d9e7d3] border-[#cfe0c8]"
                      : "bg-[#eae9e0] border-[#dad7cb]"
                  }`}
                >
                  {/* 3D circular display plinth shadow */}
                  <div
                    className={`pointer-events-none absolute bottom-4 w-28 h-6 rounded-full blur-[1px] ${
                      plant.unlocked
                        ? "bg-gradient-to-b from-white/75 to-[#b5cca9]/75 shadow-[0_4px_10px_rgba(31,48,38,0.16)]"
                        : "bg-[#cbc8bc]/70"
                    }`}
                  />

                  <span
                    className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border shadow-xs"
                    style={{
                      backgroundColor: rarity.bg,
                      color: rarity.color,
                      borderColor: rarity.border,
                    }}
                  >
                    {rarity.label}
                  </span>

                  {plant.unlocked ? (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 border border-[#cce0d1] text-[10px] font-semibold text-[#2a6242] shadow-xs">
                      <Sparkles className="w-2.5 h-2.5" />
                      Unlocked
                    </span>
                  ) : (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/85 border border-[#dcd9ce] text-[10px] font-semibold text-[#6e7b72]">
                      <Lock className="w-2.5 h-2.5" />
                      Locked
                    </span>
                  )}

                  <div className={plant.unlocked ? "relative z-10 float-3d-gentle" : "relative z-10"}>
                    <PlantArtwork
                      slug={plant.slug}
                      stage={previewStage}
                      accentColor={plant.accentColor}
                      secondaryColor={plant.secondaryColor}
                      locked={!plant.unlocked}
                      animate={plant.unlocked}
                      className="w-36 h-36 drop-shadow-[0_10px_14px_rgba(31,48,38,0.16)]"
                    />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h2 className="font-serif text-xl font-semibold text-[#1f3026] leading-tight">
                    {plant.name}
                  </h2>
                  <p className="text-xs italic text-[#68786d] mt-0.5">{plant.scientificName}</p>
                  <p className="text-sm text-[#4e6053] mt-2.5 leading-relaxed flex-1">
                    {plant.description}
                  </p>

                  {plant.unlocked ? (
                    <div className="mt-4 pt-3.5 border-t border-[#eeeae0] flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#5e7063]">
                        {getUnlockLabel(plant)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSpeciesId(plant.id);
                          setModalOpen(true);
                        }}
                        className="btn-3d-emerald inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Plant
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 pt-3.5 border-t border-[#e1ded3] space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#58675d]">{getUnlockLabel(plant)}</span>
                        <span className="font-semibold text-[#1f3026] tabular-nums">
                          {plant.progressCurrent}/{plant.progressTarget}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full progress-track-3d overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2f6f4e] to-[#4ea173] progress-fill-3d transition-all duration-500"
                          style={{ width: `${plant.progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </article>
            </div>
          );
        })}
      </div>

      <HabitModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
        plants={data.plants}
        occupiedPlots={occupiedPlots}
        defaultSpeciesId={selectedSpeciesId}
      />
    </AppShell>
  );
}

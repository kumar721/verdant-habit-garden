"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Calendar, Flame, Sparkles, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DbSetupNotice } from "@/components/DbSetupNotice";
import { PlantArtwork } from "@/components/PlantArtwork";
import type { ProgressPayload } from "@/lib/types";

const INTENSITY_CLASSES = [
  "bg-gradient-to-b from-[#f4f1e8] to-[#eae6d9] border-[#dcd6c6]",
  "bg-gradient-to-b from-[#e4f0e1] to-[#cfe2cc] border-[#b7d1b2]",
  "bg-gradient-to-b from-[#b6dab3] to-[#98c694] border-[#7fb17b]",
  "bg-gradient-to-b from-[#6ab278] to-[#4d985d] border-[#3d804c]",
  "bg-gradient-to-b from-[#3d8660] to-[#265f42] border-[#1d4b33]",
];

export default function ProgressPage() {
  const [data, setData] = useState<ProgressPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<{ code?: string; message?: string } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/progress", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setDbError({ code: json.code, message: json.error });
        setData(null);
        return;
      }
      setDbError(null);
      setData(json as ProgressPayload);
    } catch {
      setDbError({ code: "DB_UNREACHABLE", message: "Could not load progress analytics." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <AppShell>
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-3xl bg-white" />
            ))}
          </div>
          <div className="h-56 rounded-3xl bg-white" />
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

  // Group 84 days into 12 columns (weeks) of 7 rows
  const weeks: Array<typeof data.heatmap> = [];
  for (let i = 0; i < data.heatmap.length; i += 7) {
    weeks.push(data.heatmap.slice(i, i + 7));
  }

  return (
    <AppShell profile={data.profile}>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e7466]">
          Growth Insights
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1f3026] mt-0.5">
          Seasons of Progress
        </h1>
        <p className="text-sm text-[#5d6e62] mt-1">
          Your watering history, streaks, and flourishing habits stored in PostgreSQL.
        </p>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-3xl card-3d card-3d-hover p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#66776c]">
            <span className="w-7 h-7 rounded-xl bg-[#faf1ed] border border-[#ebd1c6] flex items-center justify-center shadow-[0_2px_0_#e5c4b6]">
              <Flame className="w-4 h-4 text-[#c96d4b]" />
            </span>
            Garden streak
          </div>
          <div className="font-serif text-3xl font-semibold text-[#1f3026] mt-2.5 tabular-nums">
            {data.summary.gardenStreak}d
          </div>
          <p className="text-xs text-[#69796e] mt-1">Best: {data.summary.bestGardenStreak} days</p>
        </div>

        <div className="rounded-3xl card-3d card-3d-hover p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#66776c]">
            <span className="w-7 h-7 rounded-xl bg-[#eef5f0] border border-[#cde0d1] flex items-center justify-center shadow-[0_2px_0_#bdd4c2]">
              <TrendingUp className="w-4 h-4 text-[#2f6f4e]" />
            </span>
            30-day rate
          </div>
          <div className="font-serif text-3xl font-semibold text-[#1f3026] mt-2.5 tabular-nums">
            {data.summary.completionRate30d}%
          </div>
          <p className="text-xs text-[#69796e] mt-1">
            {data.summary.activeDays30d} active days this month
          </p>
        </div>

        <div className="rounded-3xl card-3d card-3d-hover p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#66776c]">
            <span className="w-7 h-7 rounded-xl bg-[#fbf4df] border border-[#ead49a] flex items-center justify-center shadow-[0_2px_0_#ddc27c]">
              <Award className="w-4 h-4 text-[#c88812]" />
            </span>
            Longest streak
          </div>
          <div className="font-serif text-3xl font-semibold text-[#1f3026] mt-2.5 tabular-nums">
            {data.summary.longestHabitStreak}d
          </div>
          <p className="text-xs text-[#69796e] mt-1">
            {data.summary.totalCompletions} total completions
          </p>
        </div>

        <div className="rounded-3xl card-3d card-3d-hover p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#66776c]">
            <span className="w-7 h-7 rounded-xl bg-[#f4f1fa] border border-[#ded6ee] flex items-center justify-center shadow-[0_2px_0_#cfc4e6]">
              <Sparkles className="w-4 h-4 text-[#6a56a0]" />
            </span>
            Gardener level
          </div>
          <div className="font-serif text-3xl font-semibold text-[#1f3026] mt-2.5 tabular-nums">
            Lv.{data.profile.level}
          </div>
          <div className="mt-2 h-2 rounded-full progress-track-3d overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d99b26] to-[#f4c85b] progress-fill-3d"
              style={{ width: `${data.profile.levelProgressPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#69796e] mt-1 tabular-nums">
            {data.profile.levelXpCurrent}/{data.profile.levelXpNext} XP to next level
          </p>
        </div>
      </div>

      {/* 12-week 3D extruded watering heatmap */}
      <section className="rounded-3xl card-3d p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h2 className="font-serif text-xl font-semibold text-[#1f3026] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#2f6f4e]" />
            12-Week Watering Heatmap
          </h2>
          <div className="flex items-center gap-1.5 text-[11px] text-[#647569]">
            <span>Less</span>
            {INTENSITY_CLASSES.map((cls, i) => (
              <span key={i} className={`w-3.5 h-3.5 rounded-[5px] border heatmap-cube-3d ${cls}`} />
            ))}
            <span>Full bloom</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2 pt-1">
          <div className="inline-flex gap-2.5 min-w-full justify-between px-1">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-2.5">
                {week.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.completedCount}/${day.totalScheduled} watered`}
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg border heatmap-cube-3d cursor-default ${INTENSITY_CLASSES[day.intensity]}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Plant leaderboard */}
        <section className="lg:col-span-7 rounded-3xl card-3d p-6">
          <h2 className="font-serif text-xl font-semibold text-[#1f3026] mb-4">
            Thriving Plants
          </h2>
          {data.habitLeaderboard.length === 0 ? (
            <p className="text-sm text-[#69796e]">Add habits to see how each plant grows over time.</p>
          ) : (
            <div className="divide-y divide-[#f0ece1]">
              {data.habitLeaderboard.map((h) => (
                <div key={h.id} className="py-3 flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#f7f5ee] border border-[#e9e5d8] flex items-center justify-center shrink-0">
                    <PlantArtwork
                      slug={h.speciesSlug}
                      stage={h.stage}
                      accentColor={h.accentColor}
                      secondaryColor={h.secondaryColor}
                      animate={false}
                      className="w-10 h-10"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1f3026] truncate">{h.title}</p>
                    <p className="text-xs text-[#647569]">
                      {h.speciesName} · <span className="text-[#2f6f4e] font-medium">{h.stageLabel}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-right shrink-0">
                    <div>
                      <div className="text-xs font-bold text-[#b35736] tabular-nums">
                        {h.currentStreak}d
                      </div>
                      <div className="text-[10px] text-[#7a887e]">streak</div>
                    </div>
                    <div className="w-12">
                      <div className="text-sm font-semibold text-[#1f3026] tabular-nums">
                        {h.totalCompletions}
                      </div>
                      <div className="text-[10px] text-[#7a887e]">waters</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Category Balance + Journal */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-3xl card-3d p-6">
            <h2 className="font-serif text-xl font-semibold text-[#1f3026] mb-4">
              Garden Balance
            </h2>
            {data.categoryBreakdown.length === 0 ? (
              <p className="text-sm text-[#69796e]">No categories logged yet.</p>
            ) : (
              <div className="space-y-3">
                {data.categoryBreakdown.map((cat) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1f3026]">
                        {cat.label}{" "}
                        <span className="font-normal text-[#728076]">
                          ({cat.habitCount} {cat.habitCount === 1 ? "plant" : "plants"})
                        </span>
                      </span>
                      <span className="font-semibold text-[#4e6053] tabular-nums">
                        {cat.completions} ({cat.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full progress-track-3d overflow-hidden">
                      <div
                        className="h-full rounded-full progress-fill-3d transition-all duration-500"
                        style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl card-3d p-6">
            <h2 className="font-serif text-xl font-semibold text-[#1f3026] mb-3">
              Garden Journal
            </h2>
            {data.recentEvents.length === 0 ? (
              <p className="text-sm text-[#69796e]">Milestones and plant unlocks appear here.</p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {data.recentEvents.map((ev) => (
                  <div key={ev.id} className="border-l-2 border-[#c3d9c8] pl-3 py-0.5">
                    <p className="text-sm font-semibold text-[#1f3026]">{ev.title}</p>
                    <p className="text-xs text-[#647569]">{ev.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Box, Droplets, Flame, Plus, Sparkles, Sun } from "lucide-react";
import { GARDEN_PLOT_COUNT } from "@/lib/plants-catalog";
import type { DailyGoalSummary, HabitWithStats } from "@/lib/types";
import { PlantArtwork } from "./PlantArtwork";

const GardenDiorama3D = dynamic(
  () => import("./GardenDiorama3D").then((m) => m.GardenDiorama3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-[380px] sm:h-[460px] rounded-3xl bg-gradient-to-b from-[#cfe7dc] to-[#eef5e8] border border-[#d6d2c2] shadow-[0_6px_0_#d0cab8,0_18px_40px_rgba(31,48,38,0.12)] flex flex-col items-center justify-center gap-2 text-[#3a5543]">
        <Box className="w-7 h-7 animate-pulse text-[#2f6f4e]" />
        <span className="text-xs font-semibold tracking-wide">Sculpting 3D garden…</span>
      </div>
    ),
  }
);

interface GardenCanvasProps {
  habits: HabitWithStats[];
  dailyGoal: DailyGoalSummary;
  onSelectHabit?: (habit: HabitWithStats) => void;
  onSelectEmptyPlot?: (plotIndex: number) => void;
  onWaterHabit?: (habit: HabitWithStats) => void;
  recentlyWateredId?: string | null;
  arrangeMode?: boolean;
  selectedMoveHabitId?: string | null;
  onMoveHabitToPlot?: (habitId: string, plotIndex: number) => void;
  compact?: boolean;
  tall?: boolean;
}

const MOOD_STYLES = {
  dawn: {
    label: "Morning Mist",
    sky: "from-[#e8eff1] via-[#f0f3ed] to-[#e4ecdf]",
    badgeBg: "bg-[#ebf2f5]/90 border-[#cedee3] text-[#416370]",
  },
  morning: {
    label: "Dewy Morning",
    sky: "from-[#eef5eb] via-[#f4f6ea] to-[#e1ecd7]",
    badgeBg: "bg-[#edf5ee]/90 border-[#cce0d0] text-[#2d6241]",
  },
  sunlit: {
    label: "Sunlit Courtyard",
    sky: "from-[#f5f3df] via-[#eef4e3] to-[#ddebd1]",
    badgeBg: "bg-[#fbf4df]/90 border-[#ead49a] text-[#8d610a]",
  },
  golden: {
    label: "Golden Hour",
    sky: "from-[#fcecc1] via-[#f7efd5] to-[#e1ecd0]",
    badgeBg: "bg-[#fdf1cf]/95 border-[#e8c66d] text-[#8c5605]",
  },
};

export function GardenCanvas({
  habits,
  dailyGoal,
  onSelectHabit,
  onSelectEmptyPlot,
  onWaterHabit,
  recentlyWateredId,
  arrangeMode = false,
  selectedMoveHabitId = null,
  onMoveHabitToPlot,
  compact = false,
  tall = false,
}: GardenCanvasProps) {
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [hoveredPlot, setHoveredPlot] = useState<number | null>(null);
  const mood = MOOD_STYLES[dailyGoal.mood] ?? MOOD_STYLES.morning;

  if (viewMode === "3d") {
    return (
      <GardenDiorama3D
        habits={habits}
        dailyGoal={dailyGoal}
        onSelectHabit={onSelectHabit}
        onSelectEmptyPlot={onSelectEmptyPlot}
        onWaterHabit={onWaterHabit}
        recentlyWateredId={recentlyWateredId}
        arrangeMode={arrangeMode}
        selectedMoveHabitId={selectedMoveHabitId}
        onMoveHabitToPlot={onMoveHabitToPlot}
        onSwitchTo2D={() => setViewMode("2d")}
        tall={tall}
      />
    );
  }

  const plotMap = new Map<number, HabitWithStats>();
  for (const h of habits) {
    if (h.plotIndex !== null && h.plotIndex >= 0 && h.plotIndex < GARDEN_PLOT_COUNT) {
      plotMap.set(h.plotIndex, h);
    }
  }

  return (
    <section
      className={`relative rounded-3xl border border-[#d9d4c2] overflow-hidden bg-gradient-to-b ${mood.sky} shadow-[0_6px_0_#d0cab8,0_18px_40px_rgba(31,48,38,0.1)]`}
    >
      {/* Top atmospheric strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium backdrop-blur-sm ${mood.badgeBg}`}
          >
            {dailyGoal.mood === "golden" ? (
              <Sparkles className="w-3.5 h-3.5" />
            ) : (
              <Sun className="w-3.5 h-3.5" />
            )}
            {mood.label}
          </span>
          {arrangeMode && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#1f3026] text-white text-xs font-medium">
              {selectedMoveHabitId
                ? "Click any plot to move or swap"
                : "Select a plant to replant"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="text-xs font-medium text-[#4f6255] bg-white/75 backdrop-blur-sm px-3 py-1 rounded-full border border-white/80 tabular-nums">
            {habits.length} / {GARDEN_PLOT_COUNT} plots planted
          </div>
          <button
            type="button"
            onClick={() => setViewMode("3d")}
            className="btn-3d-emerald inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
          >
            <Box className="w-3.5 h-3.5" />
            3D view
          </button>
        </div>
      </div>

      {/* Raised wooden garden courtyard */}
      <div className={`relative z-10 ${compact ? "px-4 pb-5 pt-2" : "px-4 sm:px-7 pb-7 pt-3"}`}>
        <div className="rounded-[24px] p-3 sm:p-4 bg-[#c5ad8c] border-[3px] border-[#9e8462] shadow-[inset_0_3px_10px_rgba(74,53,31,0.28),0_6px_0_#856a4a,0_14px_26px_rgba(45,62,48,0.16)]">
          <div className="rounded-[18px] p-2.5 sm:p-3.5 bg-[#d6e3cb] bg-[radial-gradient(#bdd0ae_1px,transparent_1px)] [background-size:16px_16px] shadow-[inset_0_2px_8px_rgba(58,86,52,0.16)]">
            <div className={`grid grid-cols-3 sm:grid-cols-4 ${compact ? "gap-2 sm:gap-2.5" : "gap-2.5 sm:gap-3.5"}`}>
              {Array.from({ length: GARDEN_PLOT_COUNT }, (_, plotIndex) => {
                const habit = plotMap.get(plotIndex);
                const isHovered = hoveredPlot === plotIndex;
                const isSelectedMove = habit && selectedMoveHabitId === habit.id;
                const isWateredFlash = habit && recentlyWateredId === habit.id;

                if (!habit) {
                  return (
                    <button
                      key={plotIndex}
                      type="button"
                      onClick={() => {
                        if (arrangeMode && selectedMoveHabitId && onMoveHabitToPlot) {
                          onMoveHabitToPlot(selectedMoveHabitId, plotIndex);
                        } else if (onSelectEmptyPlot) {
                          onSelectEmptyPlot(plotIndex);
                        }
                      }}
                      onMouseEnter={() => setHoveredPlot(plotIndex)}
                      onMouseLeave={() => setHoveredPlot(null)}
                      aria-label={`Empty garden plot ${plotIndex + 1}`}
                      className={`group relative rounded-2xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center cursor-pointer ${
                        compact ? "h-[92px] sm:h-[108px]" : "h-[112px] sm:h-[140px]"
                      } ${
                        arrangeMode && selectedMoveHabitId
                          ? "border-[#2f6f4e] bg-[#e9f4eb] hover:bg-[#dceee0]"
                          : "border-[#a7ba9b]/80 bg-[#c9d8bd]/55 hover:bg-[#dce8d2]/85 hover:border-[#6e9973]"
                      }`}
                    >
                      <span className="w-8 h-8 rounded-full flex items-center justify-center bg-white/65 text-[#5b7559] group-hover:bg-white group-hover:text-[#2f6f4e] group-hover:scale-105 transition-all shadow-xs">
                        <Plus className="w-4 h-4" />
                      </span>
                    </button>
                  );
                }

                const completed = habit.todayCompleted;
                return (
                  <div
                    key={plotIndex}
                    onMouseEnter={() => setHoveredPlot(plotIndex)}
                    onMouseLeave={() => setHoveredPlot(null)}
                    className={`group relative rounded-2xl transition-all duration-200 ${
                      compact ? "h-[92px] sm:h-[108px]" : "h-[112px] sm:h-[140px]"
                    } ${
                      isSelectedMove
                        ? "ring-3 ring-[#2f6f4e] ring-offset-2 ring-offset-[#d6e3cb] bg-[#f7fbf5] scale-[1.03]"
                        : completed
                        ? "bg-gradient-to-b from-[#fafdf6] to-[#e9f3df] border border-[#b2cfa7] shadow-[0_3px_0_#a5c799,0_8px_16px_rgba(47,111,78,0.14)]"
                        : habit.growth.isThirsty
                        ? "bg-gradient-to-b from-[#f8f3ea] to-[#ede2d2] border border-[#d5c1a5] shadow-[0_3px_0_#c6b092]"
                        : "bg-gradient-to-b from-[#f7f8f1] to-[#e6eedb] border border-[#c3d1b7] shadow-[0_3px_0_#b1c3a4]"
                    } ${isHovered && !isSelectedMove ? "-translate-y-1" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (arrangeMode && onMoveHabitToPlot) {
                          if (selectedMoveHabitId && selectedMoveHabitId !== habit.id) {
                            onMoveHabitToPlot(selectedMoveHabitId, plotIndex);
                          } else if (onSelectHabit) {
                            onSelectHabit(habit);
                          }
                        } else if (onSelectHabit) {
                          onSelectHabit(habit);
                        }
                      }}
                      className="w-full h-full flex flex-col items-center justify-end pb-1.5 px-1 cursor-pointer"
                    >
                      <span
                        className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-semibold tracking-wide uppercase ${
                          habit.growth.stage === "flourishing"
                            ? "bg-[#fdf0c4] text-[#8d5d09]"
                            : completed
                            ? "bg-[#e1f1e5] text-[#265f40]"
                            : "bg-white/75 text-[#5b6f61]"
                        }`}
                      >
                        {compact ? habit.growth.label.slice(0, 5) : habit.growth.label}
                      </span>

                      {habit.currentStreak > 0 && (
                        <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#faf0eb] border border-[#eacbc0] text-[9px] font-bold text-[#b85835] tabular-nums">
                          <Flame className="w-2.5 h-2.5" />
                          {habit.currentStreak}
                        </span>
                      )}

                      <div className={`relative flex items-center justify-center ${isWateredFlash ? "bloom-pop" : ""}`}>
                        <PlantArtwork
                          slug={habit.species.slug}
                          stage={habit.growth.stage}
                          accentColor={habit.species.accentColor}
                          secondaryColor={habit.species.secondaryColor}
                          thirsty={habit.growth.isThirsty && !completed}
                          animate
                          className={compact ? "w-14 h-14 sm:w-16 sm:h-16" : "w-16 h-16 sm:w-24 sm:h-24"}
                        />
                        {isWateredFlash && (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <Droplets className="w-8 h-8 text-[#4e82ae] water-splash-anim" />
                            <span className="absolute -top-2 text-xs font-bold text-[#2f6f4e] sparkle-float">
                              +15 XP
                            </span>
                          </div>
                        )}
                      </div>

                      <span className="w-full text-center truncate text-[10px] sm:text-[11px] font-medium text-[#2c3f32] px-1">
                        {habit.title}
                      </span>
                    </button>

                    {!arrangeMode && onWaterHabit && !completed && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onWaterHabit(habit);
                        }}
                        title={`Water "${habit.title}"`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute bottom-7 right-1.5 w-6 h-6 rounded-full bg-[#2f6f4e] text-white shadow-md flex items-center justify-center hover:bg-[#23563c] transition-all cursor-pointer"
                      >
                        <Droplets className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

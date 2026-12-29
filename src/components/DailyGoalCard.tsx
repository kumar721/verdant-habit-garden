"use client";

import { Flame, Sparkles, Sun } from "lucide-react";
import type { DailyGoalSummary } from "@/lib/types";

interface DailyGoalCardProps {
  dailyGoal: DailyGoalSummary;
  unlockedPlantsCount: number;
  totalPlantsCount: number;
}

export function DailyGoalCard({
  dailyGoal,
  unlockedPlantsCount,
  totalPlantsCount,
}: DailyGoalCardProps) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (dailyGoal.progressPct / 100) * circumference;

  return (
    <div
      className={`rounded-3xl p-5 transition-all duration-500 ${
        dailyGoal.isMet ? "card-3d-golden" : "card-3d"
      }`}
    >
      <div className="flex items-center gap-4">
        {/* Progress Ring */}
        <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 92 92">
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke={dailyGoal.isMet ? "#f1e0a8" : "#eae6d9"}
              strokeWidth="8"
            />
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke={dailyGoal.isMet ? "#d99b26" : "#2f6f4e"}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
            <span className="font-serif text-xl font-semibold text-[#1f3026] tabular-nums">
              {dailyGoal.completedCount}/{dailyGoal.targetCount}
            </span>
            <span className="text-[10px] font-medium text-[#647569] mt-1">today</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#647569]">
            {dailyGoal.isMet ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#c88812]" />
                <span className="text-[#9e6809]">Daily Goal Complete</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-[#c88812]" />
                <span>Daily Goal</span>
              </>
            )}
          </div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#1f3026] mt-0.5 leading-snug">
            {dailyGoal.isMet
              ? "Golden Hour achieved"
              : dailyGoal.targetCount === 0
              ? "Plant your first habit"
              : `${dailyGoal.targetCount - dailyGoal.completedCount} more to unlock Golden Hour`}
          </h2>

          <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs text-[#54665a]">
            <span className="inline-flex items-center gap-1 font-medium tabular-nums">
              <Flame className="w-3.5 h-3.5 text-[#c96d4b]" />
              {dailyGoal.gardenStreak}d garden streak
            </span>
            <span className="h-3 w-px bg-[#dedad0]" />
            <span className="font-medium tabular-nums">
              {unlockedPlantsCount}/{totalPlantsCount} plants unlocked
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

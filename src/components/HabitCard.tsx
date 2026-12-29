"use client";

import { Check, Droplets, Flame, Minus, Pencil, Plus, Sun } from "lucide-react";
import { CATEGORY_META } from "@/lib/plants-catalog";
import type { HabitWithStats } from "@/lib/types";
import { PlantArtwork } from "./PlantArtwork";

interface HabitCardProps {
  habit: HabitWithStats;
  busy?: boolean;
  onToggle: (habit: HabitWithStats, action: "toggle" | "increment" | "decrement") => void;
  onEdit: (habit: HabitWithStats) => void;
  onInspect: (habit: HabitWithStats) => void;
}

export function HabitCard({ habit, busy = false, onToggle, onEdit, onInspect }: HabitCardProps) {
  const cat = CATEGORY_META[habit.category];
  const isMulti = habit.targetPerDay > 1;
  const completed = habit.todayCompleted;

  return (
    <article
      className={`group rounded-2xl p-4 card-3d-hover ${
        completed ? "card-3d-emerald" : "card-3d"
      }`}
    >
      <div className="flex items-start gap-3.5">
        {/* Check-in / Water Button */}
        {!isMulti ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onToggle(habit, "toggle")}
            aria-label={completed ? `Uncheck ${habit.title}` : `Complete ${habit.title}`}
            className={`mt-1 w-9 h-9 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-60 ${
              completed
                ? "bg-[#2f6f4e] border-[#2f6f4e] text-white scale-100 hover:bg-[#25593e]"
                : "bg-[#faf9f4] border-[#c8c2b0] text-[#7a8a7f] hover:border-[#2f6f4e] hover:bg-[#eef5f0] hover:text-[#2f6f4e]"
            }`}
          >
            {completed ? (
              <Check className="w-4.5 h-4.5" strokeWidth={2.8} />
            ) : (
              <Droplets className="w-4 h-4" />
            )}
          </button>
        ) : (
          <div className="mt-0.5 flex flex-col items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={busy || habit.todayCount >= habit.targetPerDay}
              onClick={() => onToggle(habit, "increment")}
              aria-label={`Log one more for ${habit.title}`}
              className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer disabled:opacity-60 ${
                completed
                  ? "bg-[#2f6f4e] border-[#2f6f4e] text-white"
                  : "bg-[#faf9f4] border-[#2f6f4e]/45 text-[#2f6f4e] hover:bg-[#eef5f0]"
              }`}
            >
              {completed ? (
                <Check className="w-4 h-4" strokeWidth={2.8} />
              ) : (
                <Plus className="w-4 h-4" strokeWidth={2.5} />
              )}
            </button>
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#485a4d] tabular-nums">
              {habit.todayCount > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onToggle(habit, "decrement")}
                  aria-label={`Decrease count for ${habit.title}`}
                  className="w-4 h-4 rounded-full bg-[#f0ede4] hover:bg-[#e3dfd3] flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
              )}
              <span>
                {habit.todayCount}/{habit.targetPerDay}
              </span>
            </div>
          </div>
        )}

        {/* Main habit info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onInspect(habit)}
              className="text-left min-w-0 cursor-pointer group/title"
            >
              <h3
                className={`text-[15px] font-semibold leading-snug transition-colors ${
                  completed
                    ? "text-[#2c5940]"
                    : "text-[#1f3026] group-hover/title:text-[#2f6f4e]"
                }`}
              >
                {habit.title}
              </h3>
              {habit.description && (
                <p className="text-xs text-[#69796e] mt-0.5 line-clamp-1">{habit.description}</p>
              )}
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {habit.currentStreak > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#faf1ed] border border-[#ebd1c6] text-[11px] font-semibold text-[#b35736] tabular-nums">
                  <Flame className="w-3 h-3" />
                  {habit.currentStreak}d
                </span>
              )}
              <button
                type="button"
                onClick={() => onEdit(habit)}
                aria-label={`Edit ${habit.title}`}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-7 h-7 rounded-full hover:bg-[#f2efe6] text-[#6d7c72] hover:text-[#1f3026] flex items-center justify-center transition-all cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Metadata + Growth Progress Bar */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border"
              style={{
                backgroundColor: cat.bg,
                color: cat.color,
                borderColor: cat.border,
              }}
            >
              {cat.label}
            </span>

            {!habit.isScheduledForSelectedDate && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#f3f1ea] text-[#738077]">
                <Sun className="w-2.5 h-2.5" />
                Rest day
              </span>
            )}

            <span className="text-[11px] text-[#5e7063] font-medium">
              {habit.species.name} ·{" "}
              <span className="text-[#2f6f4e] font-semibold">{habit.growth.label}</span>
            </span>

            {habit.growth.isThirsty && !completed && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#3f759e] bg-[#edf5fb] border border-[#cce0ef] px-2 py-0.5 rounded-full">
                <Droplets className="w-2.5 h-2.5" />
                Needs water
              </span>
            )}
          </div>

          {/* Bottom row: weekly dots + growth bar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1" aria-label="Weekly progress">
              {habit.weekHistory.map((day) => (
                <div key={day.date} className="flex flex-col items-center gap-0.5">
                  <span
                    title={`${day.label} (${day.date}): ${
                      day.completed ? "Completed" : day.scheduled ? "Scheduled" : "Rest day"
                    }`}
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold transition-colors ${
                      day.completed
                        ? "bg-[#2f6f4e] text-white"
                        : day.isToday
                        ? "border-2 border-[#2f6f4e] bg-[#eef5f0] text-[#2f6f4e]"
                        : !day.scheduled
                        ? "bg-[#f2f0e9] text-[#b4b8b0]"
                        : day.isFuture
                        ? "bg-[#f6f5ef] border border-[#e6e2d5] text-[#a5aea7]"
                        : "bg-[#edeae0] text-[#7c8880]"
                    }`}
                  >
                    {day.completed ? "✓" : day.label.slice(0, 1)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 min-w-[120px] flex-1 max-w-[180px]">
              <div className="flex-1 h-1.5 rounded-full bg-[#ece9de] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${habit.growth.progressPct}%`,
                    backgroundColor:
                      habit.growth.stage === "flourishing"
                        ? "#d99b26"
                        : habit.species.accentColor,
                  }}
                />
              </div>
              <span className="text-[10px] font-semibold text-[#6a7a6f] tabular-nums shrink-0">
                {habit.growth.nextThreshold
                  ? `${habit.totalCompletions}/${habit.growth.nextThreshold}`
                  : "Max"}
              </span>
            </div>
          </div>
        </div>

        {/* Mini plant preview */}
        <button
          type="button"
          onClick={() => onInspect(habit)}
          aria-label={`Inspect ${habit.species.name}`}
          className="hidden sm:flex w-14 h-14 rounded-2xl bg-[#f7f5ee] border border-[#ebe7d9] items-center justify-center shrink-0 hover:border-[#c3d5c6] hover:bg-[#eff5ef] transition-colors cursor-pointer"
        >
          <PlantArtwork
            slug={habit.species.slug}
            stage={habit.growth.stage}
            accentColor={habit.species.accentColor}
            secondaryColor={habit.species.secondaryColor}
            thirsty={habit.growth.isThirsty && !completed}
            animate={false}
            className="w-12 h-12"
          />
        </button>
      </div>
    </article>
  );
}

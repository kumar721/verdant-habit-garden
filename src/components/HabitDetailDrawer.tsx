"use client";

import { Check, Droplets, Flame, Pencil, Trash2, X } from "lucide-react";
import { GROWTH_STAGES } from "@/lib/garden-logic";
import { CATEGORY_META, RARITY_META } from "@/lib/plants-catalog";
import type { HabitWithStats } from "@/lib/types";
import { PlantArtwork } from "./PlantArtwork";

interface HabitDetailDrawerProps {
  habit: HabitWithStats | null;
  onClose: () => void;
  onWater: (habit: HabitWithStats) => void;
  onEdit: (habit: HabitWithStats) => void;
  onDelete: (habit: HabitWithStats) => void;
  busy?: boolean;
}

export function HabitDetailDrawer({
  habit,
  onClose,
  onWater,
  onEdit,
  onDelete,
  busy = false,
}: HabitDetailDrawerProps) {
  if (!habit) return null;

  const cat = CATEGORY_META[habit.category];
  const rarity = RARITY_META[habit.species.rarity];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f3026]/30 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#fcfbf7] rounded-3xl border border-[#dcd7c7] shadow-[0_24px_60px_rgba(24,40,30,0.22)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top sunlit botanical hero */}
        <div className="relative bg-gradient-to-b from-[#edf4ea] to-[#e1ecdb] px-6 pt-5 pb-4 flex flex-col items-center text-center border-b border-[#d5dfd0]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/80 border border-[#d6ded2] flex items-center justify-center text-[#5d6e62] hover:text-[#1f3026] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <PlantArtwork
            slug={habit.species.slug}
            stage={habit.growth.stage}
            accentColor={habit.species.accentColor}
            secondaryColor={habit.species.secondaryColor}
            thirsty={habit.growth.isThirsty && !habit.todayCompleted}
            className="w-32 h-32"
          />

          <div className="flex items-center gap-1.5 mt-1">
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-semibold border"
              style={{ backgroundColor: cat.bg, color: cat.color, borderColor: cat.border }}
            >
              {cat.label}
            </span>
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-semibold border"
              style={{ backgroundColor: rarity.bg, color: rarity.color, borderColor: rarity.border }}
            >
              {rarity.label}
            </span>
          </div>

          <h2 className="font-serif text-2xl font-semibold text-[#1f3026] mt-2 leading-tight">
            {habit.title}
          </h2>
          <p className="text-xs italic text-[#5c6e62] mt-0.5">
            {habit.species.name} ({habit.species.scientificName})
          </p>
        </div>

        <div className="p-5 space-y-4">
          {habit.description && (
            <p className="text-sm text-[#4a5c50] bg-white border border-[#e7e3d6] rounded-xl px-3.5 py-2.5">
              {habit.description}
            </p>
          )}

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-white border border-[#e7e3d6] py-3 px-2">
              <div className="flex items-center justify-center gap-1 font-serif text-xl font-semibold text-[#b35736] tabular-nums">
                <Flame className="w-4 h-4" />
                {habit.currentStreak}
              </div>
              <div className="text-[10px] font-medium text-[#69796e] mt-0.5">Current streak</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e7e3d6] py-3 px-2">
              <div className="font-serif text-xl font-semibold text-[#1f3026] tabular-nums">
                {habit.bestStreak}
              </div>
              <div className="text-[10px] font-medium text-[#69796e] mt-0.5">Best streak</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e7e3d6] py-3 px-2">
              <div className="font-serif text-xl font-semibold text-[#2f6f4e] tabular-nums">
                {habit.totalCompletions}
              </div>
              <div className="text-[10px] font-medium text-[#69796e] mt-0.5">Total waters</div>
            </div>
          </div>

          {/* 5-stage growth strip */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-[#314437]">Growth journey</span>
              <span className="text-[#647569] tabular-nums">
                {habit.growth.nextThreshold
                  ? `${habit.growth.nextThreshold - habit.totalCompletions} more to next stage`
                  : "Fully flourishing"}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {GROWTH_STAGES.map((st, idx) => {
                const reached = habit.growth.stageIndex >= idx;
                const current = habit.growth.stageIndex === idx;
                return (
                  <div
                    key={st.key}
                    className={`rounded-xl border p-1.5 flex flex-col items-center text-center ${
                      current
                        ? "bg-[#eef5f0] border-[#2f6f4e]"
                        : reached
                        ? "bg-white border-[#c8dacd]"
                        : "bg-[#f3f2ec] border-[#e6e2d5] opacity-55"
                    }`}
                  >
                    <PlantArtwork
                      slug={habit.species.slug}
                      stage={st.key}
                      accentColor={habit.species.accentColor}
                      secondaryColor={habit.species.secondaryColor}
                      animate={false}
                      className="w-10 h-10"
                    />
                    <span className="text-[9px] font-semibold text-[#2e4234] leading-tight">
                      {st.label}
                    </span>
                    <span className="text-[8px] text-[#708075] tabular-nums">
                      {st.minCompletions}+
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => onWater(habit)}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                habit.todayCompleted
                  ? "bg-[#e7f2ea] text-[#265f40] border border-[#b6d5be] hover:bg-[#dcebe0]"
                  : "bg-[#2f6f4e] text-white hover:bg-[#24593d]"
              }`}
            >
              {habit.todayCompleted ? (
                <>
                  <Check className="w-4 h-4" />
                  Watered today
                </>
              ) : (
                <>
                  <Droplets className="w-4 h-4" />
                  Water habit
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(habit);
              }}
              aria-label="Edit habit"
              className="w-10 h-10 rounded-full bg-white border border-[#ded9ca] text-[#4e6053] hover:text-[#1f3026] hover:border-[#b7c4b9] flex items-center justify-center cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onDelete(habit)}
              aria-label="Delete habit"
              className="w-10 h-10 rounded-full bg-white border border-[#ebd1c6] text-[#b85835] hover:bg-[#faf1ed] flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

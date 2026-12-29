"use client";

import { useEffect, useState } from "react";
import { Lock, X } from "lucide-react";
import {
  CATEGORY_META,
  DAY_LETTERS,
  GARDEN_PLOT_COUNT,
  RARITY_META,
  type FrequencyType,
  type HabitCategory,
} from "@/lib/plants-catalog";
import type { HabitWithStats, PlantSpecies } from "@/lib/types";
import { PlantArtwork } from "./PlantArtwork";

interface HabitModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  plants: PlantSpecies[];
  occupiedPlots: Map<number, string>;
  editingHabit?: HabitWithStats | null;
  defaultPlotIndex?: number | null;
  defaultSpeciesId?: number | null;
}

const CATEGORIES: HabitCategory[] = ["mind", "body", "focus", "creative", "care", "social"];

export function HabitModal({
  open,
  onClose,
  onSaved,
  plants,
  occupiedPlots,
  editingHabit = null,
  defaultPlotIndex = null,
  defaultSpeciesId = null,
}: HabitModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<HabitCategory>("body");
  const [speciesId, setSpeciesId] = useState<number>(0);
  const [frequencyType, setFrequencyType] = useState<FrequencyType>("daily");
  const [frequencyDays, setFrequencyDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [targetPerDay, setTargetPerDay] = useState<number>(1);
  const [plotIndex, setPlotIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingHabit) {
      setTitle(editingHabit.title);
      setDescription(editingHabit.description);
      setCategory(editingHabit.category);
      setSpeciesId(editingHabit.speciesId);
      setFrequencyType(editingHabit.frequencyType);
      setFrequencyDays(editingHabit.frequencyDays);
      setTargetPerDay(editingHabit.targetPerDay);
      setPlotIndex(editingHabit.plotIndex);
    } else {
      const firstUnlocked =
        plants.find((p) => p.id === defaultSpeciesId && p.unlocked) ??
        plants.find((p) => p.unlocked) ??
        plants[0];
      setTitle("");
      setDescription("");
      setCategory("body");
      setSpeciesId(firstUnlocked?.id ?? 0);
      setFrequencyType("daily");
      setFrequencyDays([0, 1, 2, 3, 4, 5, 6]);
      setTargetPerDay(1);
      if (defaultPlotIndex !== null) {
        setPlotIndex(defaultPlotIndex);
      } else {
        let free: number | null = null;
        for (let i = 0; i < GARDEN_PLOT_COUNT; i++) {
          if (!occupiedPlots.has(i)) {
            free = i;
            break;
          }
        }
        setPlotIndex(free);
      }
    }
  }, [open, editingHabit, plants, defaultPlotIndex, defaultSpeciesId, occupiedPlots]);

  if (!open) return null;

  const handleFrequencyChange = (next: FrequencyType) => {
    setFrequencyType(next);
    if (next === "daily") setFrequencyDays([0, 1, 2, 3, 4, 5, 6]);
    else if (next === "weekdays") setFrequencyDays([1, 2, 3, 4, 5]);
  };

  const toggleDay = (d: number) => {
    setFrequencyType("custom");
    setFrequencyDays((prev) => {
      if (prev.includes(d)) {
        return prev.length > 1 ? prev.filter((x) => x !== d) : prev;
      }
      return [...prev, d].sort((a, b) => a - b);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please give your habit a short name.");
      return;
    }
    setSaving(true);
    setError(null);

    try {
      const url = editingHabit ? `/api/habits/${editingHabit.id}` : "/api/habits";
      const method = editingHabit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          speciesId,
          plotIndex,
          frequencyType,
          frequencyDays,
          targetPerDay,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save habit.");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Network error while saving habit.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f3026]/35 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#fcfbf7] rounded-3xl border border-[#dcd7c7] shadow-[0_24px_60px_rgba(24,40,30,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#fcfbf7]/95 backdrop-blur-sm border-b border-[#e8e4d7]">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1f3026]">
              {editingHabit ? "Tend habit" : "Plant a new habit"}
            </h2>
            <p className="text-xs text-[#647569]">
              Every completed check-in waters this plant into bloom.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white border border-[#e4e0d2] flex items-center justify-center text-[#5d6e62] hover:text-[#1f3026] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-[#faf0eb] border border-[#e8cbbd] text-xs font-medium text-[#a34c2d]">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#314437] uppercase tracking-wider">
              Habit name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Morning walk, Read 20 pages, Drink water"
              maxLength={80}
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#dcd7c7] text-sm text-[#1f3026] placeholder:text-[#96a198] focus:outline-none focus:border-[#2f6f4e] focus:ring-2 focus:ring-[#2f6f4e]/15"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#314437] uppercase tracking-wider">
              Gentle cue or note (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Right after pouring morning tea"
              maxLength={240}
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#dcd7c7] text-sm text-[#1f3026] placeholder:text-[#96a198] focus:outline-none focus:border-[#2f6f4e] focus:ring-2 focus:ring-[#2f6f4e]/15"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#314437] uppercase tracking-wider">
              Category
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? "border-transparent shadow-xs ring-2"
                        : "bg-white border-[#e4e0d2] text-[#5d6e62] hover:border-[#cfd8cf]"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: meta.bg,
                            color: meta.color,
                            borderColor: meta.border,
                            boxShadow: `0 0 0 1.5px ${meta.color}`,
                          }
                        : undefined
                    }
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Plant species picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#314437] uppercase tracking-wider">
                Choose a plant
              </label>
              <span className="text-[11px] text-[#6d7d72]">
                {plants.filter((p) => p.unlocked).length} of {plants.length} unlocked
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {plants.map((plant) => {
                const selected = speciesId === plant.id;
                const locked = !plant.unlocked;
                const rarity = RARITY_META[plant.rarity];
                return (
                  <button
                    key={plant.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setSpeciesId(plant.id)}
                    title={
                      locked
                        ? plant.unlockType === "streak"
                          ? `Unlock with a ${plant.unlockThreshold}-day streak`
                          : `Unlock with ${plant.unlockThreshold} total completions`
                        : plant.name
                    }
                    className={`relative p-2 rounded-2xl border flex flex-col items-center text-center transition-all ${
                      locked
                        ? "bg-[#f3f2ec] border-[#e4e0d2] cursor-not-allowed opacity-75"
                        : selected
                        ? "bg-[#eef5f0] border-[#2f6f4e] ring-2 ring-[#2f6f4e]/25 cursor-pointer"
                        : "bg-white border-[#e4e0d2] hover:border-[#b9cbbd] cursor-pointer"
                    }`}
                  >
                    {locked && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-white border border-[#dedad0] flex items-center justify-center">
                        <Lock className="w-2.5 h-2.5 text-[#7d8a81]" />
                      </span>
                    )}
                    <PlantArtwork
                      slug={plant.slug}
                      stage="blooming"
                      accentColor={plant.accentColor}
                      secondaryColor={plant.secondaryColor}
                      locked={locked}
                      animate={false}
                      className="w-12 h-12"
                    />
                    <span className="text-[10px] font-semibold text-[#1f3026] leading-tight line-clamp-1 mt-0.5">
                      {plant.name.split(" ").slice(-1)[0]}
                    </span>
                    <span
                      className="text-[9px] font-medium mt-0.5"
                      style={{ color: locked ? "#7b877e" : rarity.color }}
                    >
                      {locked
                        ? plant.unlockType === "streak"
                          ? `${plant.unlockThreshold}d streak`
                          : `${plant.unlockThreshold} logs`
                        : rarity.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Schedule & Daily target */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#314437] uppercase tracking-wider">
                Schedule
              </label>
              <div className="flex gap-1.5">
                {(["daily", "weekdays", "custom"] as FrequencyType[]).map((ft) => (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => handleFrequencyChange(ft)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                      frequencyType === ft
                        ? "bg-[#2f6f4e] text-white border-[#2f6f4e]"
                        : "bg-white text-[#5d6e62] border-[#e4e0d2] hover:border-[#cfd8cf]"
                    }`}
                  >
                    {ft}
                  </button>
                ))}
              </div>
              <div className="flex justify-between gap-1 pt-0.5">
                {DAY_LETTERS.map((letter, idx) => {
                  const active = frequencyDays.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`w-8 h-8 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-[#e3f0e6] text-[#245e3f] border border-[#9ac3a5]"
                          : "bg-white text-[#8c9890] border border-[#e4e0d2]"
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#314437] uppercase tracking-wider">
                Daily goal count
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={targetPerDay}
                  onChange={(e) => setTargetPerDay(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                  className="w-20 px-3 py-2 rounded-xl bg-white border border-[#dcd7c7] text-sm font-semibold text-[#1f3026] text-center tabular-nums focus:outline-none focus:border-[#2f6f4e]"
                />
                <span className="text-xs text-[#647569]">
                  {targetPerDay === 1
                    ? "Simple one-tap daily check-in"
                    : `${targetPerDay} taps to water completely each day`}
                </span>
              </div>

              <div className="pt-1 flex items-center gap-2">
                <span className="text-xs text-[#647569]">Garden plot:</span>
                <select
                  value={plotIndex === null ? "" : String(plotIndex)}
                  onChange={(e) => setPlotIndex(e.target.value === "" ? null : Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#dcd7c7] text-xs font-medium text-[#1f3026] focus:outline-none focus:border-[#2f6f4e]"
                >
                  <option value="">Auto-assign</option>
                  {Array.from({ length: GARDEN_PLOT_COUNT }, (_, i) => {
                    const occupantId = occupiedPlots.get(i);
                    const occupiedByOther = occupantId && occupantId !== editingHabit?.id;
                    return (
                      <option key={i} value={i} disabled={Boolean(occupiedByOther) && !editingHabit}>
                        Plot {i + 1} {occupiedByOther ? "(swap)" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#e8e4d7]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-sm font-medium text-[#5d6e62] hover:bg-[#efece2] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-full bg-[#2f6f4e] text-white text-sm font-semibold hover:bg-[#24593d] disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
            >
              {saving ? "Planting..." : editingHabit ? "Save changes" : "Plant habit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

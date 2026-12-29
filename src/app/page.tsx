"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
  Sprout,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  CelebrationToastStack,
  type ToastNotice,
} from "@/components/CelebrationToast";
import { DailyGoalCard } from "@/components/DailyGoalCard";
import { DbSetupNotice } from "@/components/DbSetupNotice";
import { GardenCanvas } from "@/components/GardenCanvas";
import { HabitCard } from "@/components/HabitCard";
import { HabitDetailDrawer } from "@/components/HabitDetailDrawer";
import { HabitModal } from "@/components/HabitModal";
import { addDays, formatReadableDate } from "@/lib/garden-logic";
import type { DashboardPayload, HabitWithStats, ToggleHabitResponse } from "@/lib/types";

export default function TodayDashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<{ code?: string; message?: string } | null>(null);
  const [busyHabitId, setBusyHabitId] = useState<string | null>(null);
  const [recentlyWateredId, setRecentlyWateredId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithStats | null>(null);
  const [defaultPlotIndex, setDefaultPlotIndex] = useState<number | null>(null);
  const [inspectHabitId, setInspectHabitId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((toast: Omit<ToastNotice, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5200);
  }, []);

  const loadDashboard = useCallback(async (dateOverride?: string | null) => {
    try {
      const target = dateOverride ?? selectedDate;
      const qs = target ? `?date=${encodeURIComponent(target)}` : "";
      const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setDbError({ code: json.code, message: json.error });
        setData(null);
        return;
      }
      setDbError(null);
      setData(json as DashboardPayload);
      if (!selectedDate) {
        setSelectedDate(json.selectedDate);
      }
    } catch {
      setDbError({
        code: "DB_UNREACHABLE",
        message: "Unable to reach the Next.js API server. Try refreshing the page.",
      });
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const occupiedPlots = useMemo(() => {
    const map = new Map<number, string>();
    for (const h of data?.habits ?? []) {
      if (h.plotIndex !== null) map.set(h.plotIndex, h.id);
    }
    return map;
  }, [data?.habits]);

  const inspectedHabit = useMemo(
    () => data?.habits.find((h) => h.id === inspectHabitId) ?? null,
    [data?.habits, inspectHabitId]
  );

  const handleToggle = async (
    habit: HabitWithStats,
    action: "toggle" | "increment" | "decrement" = "toggle"
  ) => {
    if (!data) return;
    setBusyHabitId(habit.id);
    try {
      const res = await fetch(`/api/habits/${habit.id}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: data.selectedDate, action }),
      });
      if (!res.ok) return;
      const result = (await res.json()) as ToggleHabitResponse;

      if (result.completed && action !== "decrement") {
        setRecentlyWateredId(habit.id);
        setTimeout(() => setRecentlyWateredId((prev) => (prev === habit.id ? null : prev)), 900);
      }

      if (result.stageChanged) {
        pushToast({
          kind: "stage",
          title: `${habit.species.name} grew to ${result.newStageLabel}!`,
          subtitle: `"${habit.title}" is thriving in your courtyard.`,
          speciesSlug: habit.species.slug,
          accentColor: habit.species.accentColor,
          secondaryColor: habit.species.secondaryColor,
        });
      }

      if (result.dailyGoalJustMet) {
        pushToast({
          kind: "goal",
          title: "Golden Hour unlocked!",
          subtitle: "You met every daily goal today (+25 bonus Sun Dew).",
        });
      }

      if (result.leveledUp) {
        pushToast({
          kind: "level",
          title: `Gardener Level ${result.newLevel}!`,
          subtitle: "Your conservatory keeps flourishing with every habit.",
        });
      }

      for (const plant of result.newlyUnlockedPlants) {
        pushToast({
          kind: "unlock",
          title: `New plant unlocked: ${plant.name}`,
          subtitle: "Visit the Conservatory or plant it in your next habit.",
          speciesSlug: plant.slug,
          accentColor: plant.accentColor,
          secondaryColor: plant.secondaryColor,
        });
      }

      await loadDashboard(data.selectedDate);
    } finally {
      setBusyHabitId(null);
    }
  };

  const handleDeleteHabit = async (habit: HabitWithStats) => {
    const confirmed = window.confirm(`Remove "${habit.title}" from your garden?`);
    if (!confirmed) return;
    await fetch(`/api/habits/${habit.id}`, { method: "DELETE" });
    setInspectHabitId(null);
    await loadDashboard(data?.selectedDate);
  };

  const shiftDate = (delta: number) => {
    if (!data) return;
    const next = addDays(data.selectedDate, delta);
    if (next > data.todayDate) return;
    setSelectedDate(next);
    loadDashboard(next);
  };

  const openNewHabit = (plotIndex: number | null = null) => {
    setEditingHabit(null);
    setDefaultPlotIndex(plotIndex);
    setModalOpen(true);
  };

  if (loading) {
    return (
      <AppShell>
        <div className="space-y-6 animate-pulse">
          <div className="h-10 w-64 rounded-2xl bg-[#e8e5d9]" />
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 h-[420px] rounded-3xl bg-[#e5ebdf]" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-32 rounded-3xl bg-[#eae7dc]" />
              <div className="h-24 rounded-2xl bg-white" />
              <div className="h-24 rounded-2xl bg-white" />
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  if (dbError || !data) {
    return (
      <AppShell>
        <DbSetupNotice
          code={dbError?.code}
          message={dbError?.message}
          onRetry={() => {
            setLoading(true);
            loadDashboard();
          }}
        />
      </AppShell>
    );
  }

  const isToday = data.selectedDate === data.todayDate;
  const remainingHabits = data.habits.filter((h) => !h.todayCompleted);
  const completedHabits = data.habits.filter((h) => h.todayCompleted);

  return (
    <AppShell profile={data.profile}>
      {/* Greeting & Date Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e7466]">
            {isToday ? "Today in your garden" : "Visiting a past day"}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1f3026] tracking-tight mt-0.5">
            {isToday ? `Good growing, ${data.profile.displayName}` : formatReadableDate(data.selectedDate)}
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              aria-label="Previous day"
              className="w-7 h-7 rounded-full bg-white border border-[#e4e0d2] flex items-center justify-center text-[#4f6255] hover:border-[#b9c8bc] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium text-[#4d6053]">
              {formatReadableDate(data.selectedDate)}
            </span>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              disabled={isToday}
              aria-label="Next day"
              className="w-7 h-7 rounded-full bg-white border border-[#e4e0d2] flex items-center justify-center text-[#4f6255] hover:border-[#b9c8bc] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {!isToday && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(data.todayDate);
                  loadDashboard(data.todayDate);
                }}
                className="text-xs font-semibold text-[#2f6f4e] hover:underline ml-1 cursor-pointer"
              >
                Back to today
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/garden"
            className="btn-3d-soft inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium"
          >
            Arrange garden
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => openNewHabit(null)}
            className="btn-3d-emerald inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New habit
          </button>
        </div>
      </div>

      {/* Main Split: Garden Courtyard + Daily Goal & Habits */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <GardenCanvas
            habits={data.habits}
            dailyGoal={data.dailyGoal}
            onSelectHabit={(habit) => setInspectHabitId(habit.id)}
            onSelectEmptyPlot={(plotIndex) => openNewHabit(plotIndex)}
            onWaterHabit={(habit) => handleToggle(habit, habit.targetPerDay > 1 ? "increment" : "toggle")}
            recentlyWateredId={recentlyWateredId}
          />

          {/* Compact Garden Journal */}
          {data.recentEvents.length > 0 && (
            <section className="rounded-3xl card-3d p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-serif text-lg font-semibold text-[#1f3026] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#c88812]" />
                  Recent Garden Moments
                </h2>
                <Link
                  href="/progress"
                  className="text-xs font-semibold text-[#2f6f4e] hover:underline"
                >
                  See full journal
                </Link>
              </div>
              <div className="divide-y divide-[#f0ece1]">
                {data.recentEvents.slice(0, 4).map((ev) => (
                  <div key={ev.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#1f3026]">{ev.title}</p>
                      <p className="text-xs text-[#69796e]">{ev.detail}</p>
                    </div>
                    <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#f4f2eb] text-[#6d7d72] shrink-0">
                      {ev.eventType.replace("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Goal Ring + Habits List */}
        <div className="lg:col-span-5 space-y-4">
          <DailyGoalCard
            dailyGoal={data.dailyGoal}
            unlockedPlantsCount={data.stats.unlockedPlantsCount}
            totalPlantsCount={data.stats.totalPlantsCount}
          />

          {data.habits.length === 0 ? (
            <div className="rounded-3xl bg-white border border-dashed border-[#c9d4c7] p-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#eef5f0] text-[#2f6f4e] flex items-center justify-center mx-auto mb-3">
                <Sprout className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#1f3026]">
                Your courtyard is ready
              </h3>
              <p className="text-sm text-[#647569] mt-1 mb-5">
                Plant your first daily habit and watch it sprout, bloom, and flourish with every check-in.
              </p>
              <button
                type="button"
                onClick={() => openNewHabit(null)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2f6f4e] text-white text-sm font-semibold hover:bg-[#24593d] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Plant first habit
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#607266]">
                    To water ({remainingHabits.length})
                  </h2>
                  <span className="text-[11px] text-[#78887d]">
                    Click any plant to inspect
                  </span>
                </div>
                {remainingHabits.length === 0 && (
                  <div className="rounded-2xl bg-[#f3f9f2] border border-[#cde2cc] px-4 py-3 text-sm text-[#2c5c3e] font-medium">
                    Every habit is watered today. Enjoy the golden light!
                  </div>
                )}
                {remainingHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    busy={busyHabitId === habit.id}
                    onToggle={handleToggle}
                    onEdit={(h) => {
                      setEditingHabit(h);
                      setDefaultPlotIndex(h.plotIndex);
                      setModalOpen(true);
                    }}
                    onInspect={(h) => setInspectHabitId(h.id)}
                  />
                ))}
              </div>

              {completedHabits.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#607266]">
                    Watered ({completedHabits.length})
                  </h2>
                  {completedHabits.map((habit) => (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      busy={busyHabitId === habit.id}
                      onToggle={handleToggle}
                      onEdit={(h) => {
                        setEditingHabit(h);
                        setDefaultPlotIndex(h.plotIndex);
                        setModalOpen(true);
                      }}
                      onInspect={(h) => setInspectHabitId(h.id)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <HabitModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => loadDashboard(data.selectedDate)}
        plants={data.plants}
        occupiedPlots={occupiedPlots}
        editingHabit={editingHabit}
        defaultPlotIndex={defaultPlotIndex}
      />

      <HabitDetailDrawer
        habit={inspectedHabit}
        onClose={() => setInspectHabitId(null)}
        onWater={(h) => handleToggle(h, h.targetPerDay > 1 ? "increment" : "toggle")}
        onEdit={(h) => {
          setEditingHabit(h);
          setDefaultPlotIndex(h.plotIndex);
          setModalOpen(true);
        }}
        onDelete={handleDeleteHabit}
        busy={busyHabitId === inspectedHabit?.id}
      />

      <CelebrationToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </AppShell>
  );
}

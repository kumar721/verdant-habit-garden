"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Check, Droplets, Flame, Flower2, Plus, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CelebrationToastStack, type ToastNotice } from "@/components/CelebrationToast";
import { DbSetupNotice } from "@/components/DbSetupNotice";
import { GardenCanvas } from "@/components/GardenCanvas";
import { HabitDetailDrawer } from "@/components/HabitDetailDrawer";
import { HabitModal } from "@/components/HabitModal";
import type { DashboardPayload, HabitWithStats } from "@/lib/types";

export default function GardenPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<{ code?: string; message?: string } | null>(null);
  const [arrangeMode, setArrangeMode] = useState(false);
  const [selectedMoveHabitId, setSelectedMoveHabitId] = useState<string | null>(null);
  const [inspectHabitId, setInspectHabitId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithStats | null>(null);
  const [defaultPlotIndex, setDefaultPlotIndex] = useState<number | null>(null);
  const [recentlyWateredId, setRecentlyWateredId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((toast: Omit<ToastNotice, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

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
      setDbError({ code: "DB_UNREACHABLE", message: "Could not load your garden." });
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

  const inspectedHabit = useMemo(
    () => data?.habits.find((h) => h.id === inspectHabitId) ?? null,
    [data?.habits, inspectHabitId]
  );

  const handleMove = async (habitId: string, plotIndex: number) => {
    const res = await fetch(`/api/habits/${habitId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plotIndex }),
    });
    if (res.ok) {
      setSelectedMoveHabitId(null);
      pushToast({
        kind: "info",
        title: "Plot updated",
        subtitle: `Moved to plot ${plotIndex + 1} in your courtyard.`,
      });
      await loadData();
    }
  };

  const handleWater = async (habit: HabitWithStats) => {
    if (!data) return;
    const res = await fetch(`/api/habits/${habit.id}/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: data.todayDate,
        action: habit.targetPerDay > 1 ? "increment" : "toggle",
      }),
    });
    if (res.ok) {
      setRecentlyWateredId(habit.id);
      setTimeout(() => setRecentlyWateredId(null), 900);
      await loadData();
    }
  };

  const handleDelete = async (habit: HabitWithStats) => {
    if (!window.confirm(`Remove "${habit.title}" from your garden?`)) return;
    await fetch(`/api/habits/${habit.id}`, { method: "DELETE" });
    setInspectHabitId(null);
    await loadData();
  };

  if (loading) {
    return (
      <AppShell>
        <div className="h-[480px] rounded-3xl bg-[#e5ebdf] animate-pulse" />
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e7466]">
            Courtyard Sanctuary
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1f3026] mt-0.5">
            Your Living Garden
          </h1>
          <p className="text-sm text-[#5d6e62] mt-1">
            {arrangeMode
              ? "Click a plant to select it, then click another plot to move or swap it."
              : "Every habit lives in its own raised bed. Water it daily to keep it blooming."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setArrangeMode((prev) => !prev);
              setSelectedMoveHabitId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium cursor-pointer ${
              arrangeMode
                ? "bg-[#1f3026] text-white border border-[#142019] shadow-[0_3px_0_#0f1913]"
                : "btn-3d-soft"
            }`}
          >
            {arrangeMode ? <Check className="w-4 h-4" /> : <ArrowLeftRight className="w-4 h-4" />}
            {arrangeMode ? "Done arranging" : "Arrange plots"}
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingHabit(null);
              setDefaultPlotIndex(null);
              setModalOpen(true);
            }}
            className="btn-3d-emerald inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Plant seed
          </button>
        </div>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
        <div className="rounded-2xl card-3d card-3d-hover p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#eef5f0] text-[#2f6f4e] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_#cfe0d3]">
            <Flower2 className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif text-2xl font-semibold text-[#1f3026] tabular-nums leading-none">
              {data.stats.bloomingCount}
            </div>
            <div className="text-xs text-[#647569] mt-1">In bloom</div>
          </div>
        </div>

        <div className="rounded-2xl card-3d card-3d-hover p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#faf1ed] text-[#c96d4b] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_#e8ccc0]">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif text-2xl font-semibold text-[#1f3026] tabular-nums leading-none">
              {data.dailyGoal.gardenStreak}d
            </div>
            <div className="text-xs text-[#647569] mt-1">Garden streak</div>
          </div>
        </div>

        <div className="rounded-2xl card-3d card-3d-hover p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#edf5fb] text-[#4e82ae] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_#c6dcec]">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif text-2xl font-semibold text-[#1f3026] tabular-nums leading-none">
              {data.stats.totalCompletions}
            </div>
            <div className="text-xs text-[#647569] mt-1">Total waters</div>
          </div>
        </div>

        <div className="rounded-2xl card-3d card-3d-hover p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#fbf4df] text-[#c48814] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_#e8d196]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif text-2xl font-semibold text-[#1f3026] tabular-nums leading-none">
              {data.stats.unlockedPlantsCount}/{data.stats.totalPlantsCount}
            </div>
            <div className="text-xs text-[#647569] mt-1">Species unlocked</div>
          </div>
        </div>
      </div>

      <GardenCanvas
        tall
        habits={data.habits}
        dailyGoal={data.dailyGoal}
        arrangeMode={arrangeMode}
        selectedMoveHabitId={selectedMoveHabitId}
        recentlyWateredId={recentlyWateredId}
        onSelectHabit={(habit) => {
          if (arrangeMode) {
            setSelectedMoveHabitId((prev) => (prev === habit.id ? null : habit.id));
          } else {
            setInspectHabitId(habit.id);
          }
        }}
        onSelectEmptyPlot={(plotIndex) => {
          setEditingHabit(null);
          setDefaultPlotIndex(plotIndex);
          setModalOpen(true);
        }}
        onMoveHabitToPlot={handleMove}
        onWaterHabit={handleWater}
      />

      <HabitModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
        plants={data.plants}
        occupiedPlots={occupiedPlots}
        editingHabit={editingHabit}
        defaultPlotIndex={defaultPlotIndex}
      />

      <HabitDetailDrawer
        habit={inspectedHabit}
        onClose={() => setInspectHabitId(null)}
        onWater={handleWater}
        onEdit={(h) => {
          setEditingHabit(h);
          setDefaultPlotIndex(h.plotIndex);
          setModalOpen(true);
        }}
        onDelete={handleDelete}
      />

      <CelebrationToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </AppShell>
  );
}

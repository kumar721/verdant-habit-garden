"use client";

import {
  addDays,
  buildHeatmapDays,
  buildWeekHistory,
  computeGardenMood,
  computeGardenStreaks,
  computeGrowthStage,
  computeHabitStreaks,
  computeLevelFromXp,
  enrichProfileLevel,
  getTodayDateForTimezone,
  isScheduledOnDate,
  isValidDateStr,
  XP_DAILY_GOAL_BONUS,
  XP_PER_COMPLETION,
  XP_STREAK_WEEK_BONUS,
} from "./garden-logic";
import {
  CATEGORY_META,
  DEFAULT_PROFILE_ID,
  GARDEN_PLOT_COUNT,
  PLANT_SPECIES_CATALOG,
  type FrequencyType,
  type HabitCategory,
} from "./plants-catalog";
import type {
  ActivityEvent,
  DashboardPayload,
  GardenerProfile,
  HabitWithStats,
  PlantSpecies,
  ProgressPayload,
  ToggleHabitResponse,
} from "./types";

export const IS_STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_MODE === "true";

const STORAGE_KEY = "verdant_garden_static_state_v1";

interface LocalHabit {
  id: string;
  title: string;
  description: string;
  category: HabitCategory;
  speciesId: number;
  plotIndex: number | null;
  frequencyType: FrequencyType;
  frequencyDays: number[];
  targetPerDay: number;
  color: string;
  isArchived: boolean;
  createdAt: string;
}

interface LocalLog {
  habitId: string;
  logDate: string;
  count: number;
  completed: boolean;
  xpAwarded: number;
  note: string;
}

interface LocalState {
  profile: {
    id: string;
    displayName: string;
    dailyGoalMode: "scheduled" | "custom";
    dailyGoalCount: number;
    xp: number;
    level: number;
    weekStartsOn: 0 | 1;
    timezone: string;
  };
  unlockedSpeciesIds: number[];
  habits: LocalHabit[];
  logs: LocalLog[];
  events: ActivityEvent[];
}

function getSpeciesById(id: number) {
  return PLANT_SPECIES_CATALOG[id - 1] ?? PLANT_SPECIES_CATALOG[0];
}

function createSeededLocalState(): LocalState {
  const today = getTodayDateForTimezone("UTC");
  const starterSpecs = [
    {
      id: "habit-sunlight",
      title: "Morning sunlight walk",
      description: "Step outside for 15 quiet minutes before checking messages.",
      category: "body" as HabitCategory,
      speciesSlug: "sunburst-marigold",
      plotIndex: 1,
      targetPerDay: 1,
      daysAgo: [1, 2, 3, 4, 5, 6, 8, 9, 10],
    },
    {
      id: "habit-hydrate",
      title: "Hydrate deeply",
      description: "Drink 4 tall glasses of water spread across the day.",
      category: "care" as HabitCategory,
      speciesSlug: "sweet-mint",
      plotIndex: 2,
      targetPerDay: 4,
      daysAgo: [1, 2, 3, 4, 5, 7, 8],
    },
    {
      id: "habit-read",
      title: "Read 20 pages",
      description: "Trade evening scrolling for a chapter of a good book.",
      category: "mind" as HabitCategory,
      speciesSlug: "lavender-spire",
      plotIndex: 5,
      targetPerDay: 1,
      daysAgo: [1, 2, 3, 4, 6],
    },
    {
      id: "habit-focus",
      title: "Deep focus block",
      description: "One distraction-free 45-minute session on meaningful work.",
      category: "focus" as HabitCategory,
      speciesSlug: "emerald-fern",
      plotIndex: 6,
      targetPerDay: 1,
      daysAgo: [1, 2, 3, 5, 6, 7],
    },
    {
      id: "habit-sketch",
      title: "Sketch or journal",
      description: "Capture three quick observations from today.",
      category: "creative" as HabitCategory,
      speciesSlug: "terracotta-tulip",
      plotIndex: 9,
      targetPerDay: 1,
      daysAgo: [3, 4],
    },
  ];

  const habits: LocalHabit[] = [];
  const logs: LocalLog[] = [];
  let xp = 0;

  for (const s of starterSpecs) {
    const spIndex = PLANT_SPECIES_CATALOG.findIndex((p) => p.slug === s.speciesSlug);
    const speciesId = spIndex >= 0 ? spIndex + 1 : 1;
    habits.push({
      id: s.id,
      title: s.title,
      description: s.description,
      category: s.category,
      speciesId,
      plotIndex: s.plotIndex,
      frequencyType: "daily",
      frequencyDays: [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: s.targetPerDay,
      color: CATEGORY_META[s.category].color,
      isArchived: false,
      createdAt: new Date().toISOString(),
    });
    for (const d of s.daysAgo) {
      xp += XP_PER_COMPLETION;
      logs.push({
        habitId: s.id,
        logDate: addDays(today, -d),
        count: s.targetPerDay,
        completed: true,
        xpAwarded: XP_PER_COMPLETION,
        note: "",
      });
    }
  }

  const lvl = computeLevelFromXp(xp);

  return {
    profile: {
      id: DEFAULT_PROFILE_ID,
      displayName: "Gardener",
      dailyGoalMode: "scheduled",
      dailyGoalCount: 4,
      xp,
      level: lvl.level,
      weekStartsOn: 1,
      timezone: "UTC",
    },
    unlockedSpeciesIds: [1, 2, 3, 4, 5, 6],
    habits,
    logs,
    events: [
      {
        id: "ev-1",
        eventType: "plant_unlocked",
        title: "Lavender Spire unlocked",
        detail: "Earned by holding a 3-day streak.",
        speciesSlug: "lavender-spire",
        speciesName: "Lavender Spire",
        habitTitle: null,
        createdAt: new Date().toISOString(),
      },
      {
        id: "ev-2",
        eventType: "plant_unlocked",
        title: "Terracotta Tulip unlocked",
        detail: "Awarded after your first 5 habit check-ins.",
        speciesSlug: "terracotta-tulip",
        speciesName: "Terracotta Tulip",
        habitTitle: null,
        createdAt: new Date().toISOString(),
      },
      {
        id: "ev-3",
        eventType: "plant_unlocked",
        title: "Bluebell Iris unlocked",
        detail: "Bloomed after reaching 10 total completions.",
        speciesSlug: "bluebell-iris",
        speciesName: "Bluebell Iris",
        habitTitle: null,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function loadLocalState(): LocalState {
  if (typeof window === "undefined") return createSeededLocalState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalState;
    }
  } catch {
    // Ignore storage read errors and fall back to seed
  }
  const seeded = createSeededLocalState();
  saveLocalState(seeded);
  return seeded;
}

function saveLocalState(state: LocalState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function buildLocalEnrichedHabits(
  state: LocalState,
  selectedDate: string,
  todayDate: string
): { habits: HabitWithStats[]; logsByHabit: Map<string, Map<string, { completed: boolean; count: number }>>; totalCompletionsAllTime: number } {
  const logsByHabit = new Map<string, Map<string, { completed: boolean; count: number }>>();
  let totalCompletionsAllTime = 0;

  for (const log of state.logs) {
    let map = logsByHabit.get(log.habitId);
    if (!map) {
      map = new Map();
      logsByHabit.set(log.habitId, map);
    }
    map.set(log.logDate, { completed: log.completed, count: log.count });
    if (log.completed) totalCompletionsAllTime += 1;
  }

  const habits = state.habits
    .filter((h) => !h.isArchived)
    .sort((a, b) => (a.plotIndex ?? 99) - (b.plotIndex ?? 99))
    .map((h): HabitWithStats => {
      const sp = getSpeciesById(h.speciesId);
      const map = logsByHabit.get(h.id) ?? new Map<string, { completed: boolean; count: number }>();
      const completedDates = new Set<string>();
      let total = 0;
      for (const [d, info] of map.entries()) {
        if (info.completed) {
          completedDates.add(d);
          total += 1;
        }
      }
      const { currentStreak, bestStreak, lastCompletedDate } = computeHabitStreaks(
        completedDates,
        h.frequencyDays,
        todayDate
      );
      const sel = map.get(selectedDate);
      const tod = map.get(todayDate);

      return {
        id: h.id,
        title: h.title,
        description: h.description,
        category: h.category,
        speciesId: h.speciesId,
        species: {
          id: h.speciesId,
          slug: sp.slug,
          name: sp.name,
          scientificName: sp.scientificName,
          rarity: sp.rarity,
          accentColor: sp.accentColor,
          secondaryColor: sp.secondaryColor,
        },
        plotIndex: h.plotIndex,
        frequencyType: h.frequencyType,
        frequencyDays: h.frequencyDays,
        targetPerDay: h.targetPerDay,
        color: h.color,
        isArchived: h.isArchived,
        createdAt: h.createdAt,
        todayCount: sel?.count ?? 0,
        todayCompleted: Boolean(sel?.completed),
        isScheduledForSelectedDate: isScheduledOnDate(selectedDate, h.frequencyDays),
        currentStreak,
        bestStreak,
        totalCompletions: total,
        lastCompletedDate,
        growth: computeGrowthStage(total, lastCompletedDate, todayDate, Boolean(tod?.completed)),
        weekHistory: buildWeekHistory(map, h.frequencyDays, selectedDate, todayDate, state.profile.weekStartsOn),
      };
    });

  return { habits, logsByHabit, totalCompletionsAllTime };
}

function buildLocalPlants(state: LocalState, totalCompletions: number, longestStreak: number): PlantSpecies[] {
  const unlockedSet = new Set(state.unlockedSpeciesIds);
  return PLANT_SPECIES_CATALOG.map((sp, idx) => {
    const id = idx + 1;
    const unlocked = sp.unlockType === "starter" || unlockedSet.has(id);
    const target = Math.max(1, sp.unlockThreshold);
    const current =
      sp.unlockType === "starter"
        ? 1
        : sp.unlockType === "streak"
        ? Math.min(target, longestStreak)
        : Math.min(target, totalCompletions);
    return {
      id,
      slug: sp.slug,
      name: sp.name,
      scientificName: sp.scientificName,
      rarity: sp.rarity,
      description: sp.description,
      accentColor: sp.accentColor,
      secondaryColor: sp.secondaryColor,
      unlockType: sp.unlockType,
      unlockThreshold: sp.unlockThreshold,
      sortOrder: sp.sortOrder,
      unlocked,
      unlockedAt: unlocked ? new Date().toISOString() : null,
      progressCurrent: unlocked ? target : current,
      progressTarget: target,
      progressPct: unlocked ? 100 : Math.min(100, Math.round((current / target) * 100)),
    };
  });
}

function buildLocalDailyTotals(
  state: LocalState,
  logsByHabit: Map<string, Map<string, { completed: boolean; count: number }>>,
  todayDate: string,
  daysBack = 180
) {
  const dailyTotals = new Map<string, { completedCount: number; targetCount: number }>();
  for (let i = daysBack; i >= 0; i--) {
    const dateStr = addDays(todayDate, -i);
    let scheduledCount = 0;
    let completedCount = 0;
    for (const h of state.habits) {
      if (h.isArchived) continue;
      if (isScheduledOnDate(dateStr, h.frequencyDays)) scheduledCount += 1;
      if (logsByHabit.get(h.id)?.get(dateStr)?.completed) completedCount += 1;
    }
    const targetCount =
      state.profile.dailyGoalMode === "custom"
        ? Math.min(state.profile.dailyGoalCount, Math.max(1, scheduledCount || state.profile.dailyGoalCount))
        : scheduledCount;
    dailyTotals.set(dateStr, { completedCount, targetCount });
  }
  return dailyTotals;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; code?: string; error: string };

export async function apiGetDashboard(dateOverride?: string | null): Promise<ApiResult<DashboardPayload>> {
  if (!IS_STATIC_DEMO) {
    const qs = dateOverride ? `?date=${encodeURIComponent(dateOverride)}` : "";
    const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) return { ok: false, code: json.code, error: json.error };
    return { ok: true, data: json as DashboardPayload };
  }

  const state = loadLocalState();
  const profile = enrichProfileLevel(state.profile);
  const todayDate = getTodayDateForTimezone(profile.timezone);
  const selectedDate = dateOverride && isValidDateStr(dateOverride) ? dateOverride : todayDate;

  const { habits, logsByHabit, totalCompletionsAllTime } = buildLocalEnrichedHabits(state, selectedDate, todayDate);
  const scheduledForDate = habits.filter((h) => h.isScheduledForSelectedDate).length;
  const completedForDate = habits.filter((h) => h.todayCompleted).length;
  const targetForDate =
    profile.dailyGoalMode === "custom"
      ? Math.max(1, Math.min(profile.dailyGoalCount, Math.max(habits.length, 1)))
      : Math.max(scheduledForDate, habits.length > 0 ? 1 : 0);

  const dailyTotals = buildLocalDailyTotals(state, logsByHabit, todayDate);
  const { gardenStreak, bestGardenStreak } = computeGardenStreaks(dailyTotals, todayDate);
  const longestStreak = habits.reduce((m, h) => Math.max(m, h.bestStreak), 0);
  const plants = buildLocalPlants(state, totalCompletionsAllTime, longestStreak);

  return {
    ok: true,
    data: {
      dbConnected: true,
      selectedDate,
      todayDate,
      profile,
      dailyGoal: {
        date: selectedDate,
        completedCount: completedForDate,
        targetCount: targetForDate,
        scheduledCount: scheduledForDate,
        progressPct: targetForDate > 0 ? Math.min(100, Math.round((completedForDate / targetForDate) * 100)) : 0,
        isMet: targetForDate > 0 && completedForDate >= targetForDate,
        gardenStreak,
        bestGardenStreak,
        mood: computeGardenMood(completedForDate, targetForDate),
      },
      habits,
      plants,
      stats: {
        totalCompletions: totalCompletionsAllTime,
        activeHabits: habits.length,
        unlockedPlantsCount: plants.filter((p) => p.unlocked).length,
        totalPlantsCount: plants.length,
        longestStreak,
        bloomingCount: habits.filter((h) => h.growth.stageIndex >= 3).length,
      },
      recentEvents: state.events.slice(0, 8),
    },
  };
}

export async function apiGetProgress(): Promise<ApiResult<ProgressPayload>> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch("/api/progress", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) return { ok: false, code: json.code, error: json.error };
    return { ok: true, data: json as ProgressPayload };
  }

  const state = loadLocalState();
  const profile = enrichProfileLevel(state.profile);
  const todayDate = getTodayDateForTimezone(profile.timezone);
  const { habits, logsByHabit, totalCompletionsAllTime } = buildLocalEnrichedHabits(state, todayDate, todayDate);
  const dailyTotals = buildLocalDailyTotals(state, logsByHabit, todayDate);
  const { gardenStreak, bestGardenStreak } = computeGardenStreaks(dailyTotals, todayDate);

  const heatmapSource = new Map<string, { completed: number; scheduled: number }>();
  for (const [d, entry] of dailyTotals.entries()) {
    let scheduled = 0;
    for (const h of state.habits) {
      if (!h.isArchived && isScheduledOnDate(d, h.frequencyDays)) scheduled += 1;
    }
    heatmapSource.set(d, { completed: entry.completedCount, scheduled });
  }
  const heatmap = buildHeatmapDays(heatmapSource, todayDate, 84);
  const last30 = heatmap.slice(-30);
  const completed30 = last30.reduce((s, d) => s + d.completedCount, 0);
  const scheduled30 = last30.reduce((s, d) => s + d.totalScheduled, 0);
  const activeDays30d = last30.filter((d) => d.completedCount > 0).length;

  const catAgg = new Map<HabitCategory, { completions: number; habitCount: number }>();
  for (const h of habits) {
    const prev = catAgg.get(h.category) ?? { completions: 0, habitCount: 0 };
    catAgg.set(h.category, { completions: prev.completions + h.totalCompletions, habitCount: prev.habitCount + 1 });
  }
  const totalCat = Math.max(1, Array.from(catAgg.values()).reduce((s, v) => s + v.completions, 0));

  return {
    ok: true,
    data: {
      dbConnected: true,
      todayDate,
      profile,
      summary: {
        totalCompletions: totalCompletionsAllTime,
        completionRate30d: scheduled30 > 0 ? Math.min(100, Math.round((completed30 / scheduled30) * 100)) : 0,
        gardenStreak,
        bestGardenStreak,
        longestHabitStreak: habits.reduce((m, h) => Math.max(m, h.bestStreak), 0),
        activeDays30d,
        xp: profile.xp,
        level: profile.level,
      },
      heatmap,
      categoryBreakdown: Array.from(catAgg.entries())
        .map(([category, v]) => ({
          category,
          label: CATEGORY_META[category].label,
          color: CATEGORY_META[category].color,
          completions: v.completions,
          habitCount: v.habitCount,
          pct: Math.round((v.completions / totalCat) * 100),
        }))
        .sort((a, b) => b.completions - a.completions),
      habitLeaderboard: [...habits]
        .sort((a, b) => b.totalCompletions - a.totalCompletions || b.currentStreak - a.currentStreak)
        .map((h) => ({
          id: h.id,
          title: h.title,
          category: h.category,
          speciesSlug: h.species.slug,
          speciesName: h.species.name,
          accentColor: h.species.accentColor,
          secondaryColor: h.species.secondaryColor,
          currentStreak: h.currentStreak,
          bestStreak: h.bestStreak,
          totalCompletions: h.totalCompletions,
          stage: h.growth.stage,
          stageLabel: h.growth.label,
        })),
      recentEvents: state.events.slice(0, 15),
    },
  };
}

export async function apiToggleHabit(
  habitId: string,
  date: string,
  action: "toggle" | "increment" | "decrement" = "toggle"
): Promise<ToggleHabitResponse | null> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch(`/api/habits/${habitId}/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, action }),
    });
    if (!res.ok) return null;
    return (await res.json()) as ToggleHabitResponse;
  }

  const state = loadLocalState();
  const todayDate = getTodayDateForTimezone(state.profile.timezone);
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return null;

  const sp = getSpeciesById(habit.speciesId);
  const prevLogsForHabit = state.logs.filter((l) => l.habitId === habitId && l.completed);
  const prevStage = computeGrowthStage(prevLogsForHabit.length, null, todayDate, false);

  const dayBefore = state.logs.filter((l) => l.logDate === date && l.completed).length;
  const scheduledToday = state.habits.filter((h) => !h.isArchived && isScheduledOnDate(date, h.frequencyDays)).length;
  const dailyTarget =
    state.profile.dailyGoalMode === "custom"
      ? Math.max(1, Math.min(state.profile.dailyGoalCount, Math.max(state.habits.length, 1)))
      : Math.max(scheduledToday, state.habits.length > 0 ? 1 : 0);

  let entry = state.logs.find((l) => l.habitId === habitId && l.logDate === date);
  const prevCount = entry?.count ?? 0;
  const prevCompleted = Boolean(entry?.completed);
  const prevXpAwarded = entry?.xpAwarded ?? 0;

  let nextCount = prevCount;
  if (action === "toggle") nextCount = prevCompleted ? 0 : habit.targetPerDay;
  else if (action === "increment") nextCount = Math.min(habit.targetPerDay, prevCount + 1);
  else nextCount = Math.max(0, prevCount - 1);

  const nextCompleted = nextCount >= habit.targetPerDay;
  const nextXpAwarded = nextCompleted ? XP_PER_COMPLETION : 0;

  if (!entry) {
    entry = { habitId, logDate: date, count: nextCount, completed: nextCompleted, xpAwarded: nextXpAwarded, note: "" };
    state.logs.push(entry);
  } else {
    entry.count = nextCount;
    entry.completed = nextCompleted;
    entry.xpAwarded = nextXpAwarded;
  }

  const completedDates = new Set(state.logs.filter((l) => l.habitId === habitId && l.completed).map((l) => l.logDate));
  const { currentStreak } = computeHabitStreaks(completedDates, habit.frequencyDays, todayDate);

  let bonusXp = 0;
  let dailyGoalJustMet = false;
  if (nextCompleted && !prevCompleted) {
    if (currentStreak > 0 && currentStreak % 7 === 0) bonusXp += XP_STREAK_WEEK_BONUS;
    if (dailyTarget > 0 && dayBefore < dailyTarget && dayBefore + 1 >= dailyTarget) {
      dailyGoalJustMet = true;
      bonusXp += XP_DAILY_GOAL_BONUS;
    }
  }

  const xpDelta = nextXpAwarded - prevXpAwarded + bonusXp;
  const prevLevel = state.profile.level;
  state.profile.xp = Math.max(0, state.profile.xp + xpDelta);
  const lvlInfo = computeLevelFromXp(state.profile.xp);
  state.profile.level = lvlInfo.level;
  const leveledUp = lvlInfo.level > prevLevel;

  const nextStage = computeGrowthStage(completedDates.size, date, todayDate, nextCompleted);
  const stageChanged = nextCompleted && !prevCompleted && nextStage.stageIndex > prevStage.stageIndex;

  if (stageChanged) {
    state.events.unshift({
      id: `ev-${Date.now()}-stage`,
      eventType: "stage_up",
      title: `${sp.name} reached ${nextStage.label}`,
      detail: `"${habit.title}" grew into its ${nextStage.label.toLowerCase()} stage.`,
      speciesSlug: sp.slug,
      speciesName: sp.name,
      habitTitle: habit.title,
      createdAt: new Date().toISOString(),
    });
  }
  if (dailyGoalJustMet) {
    state.events.unshift({
      id: `ev-${Date.now()}-goal`,
      eventType: "goal_met",
      title: "Golden Hour unlocked",
      detail: `Completed all ${dailyTarget} daily goal habits (+${XP_DAILY_GOAL_BONUS} Sun Dew).`,
      speciesSlug: null,
      speciesName: null,
      habitTitle: null,
      createdAt: new Date().toISOString(),
    });
  }
  if (leveledUp) {
    state.events.unshift({
      id: `ev-${Date.now()}-lvl`,
      eventType: "level_up",
      title: `Reached Gardener Level ${lvlInfo.level}`,
      detail: "Your steady care keeps the conservatory thriving.",
      speciesSlug: null,
      speciesName: null,
      habitTitle: null,
      createdAt: new Date().toISOString(),
    });
  }

  const totalCompletions = state.logs.filter((l) => l.completed).length;
  const unlockedSet = new Set(state.unlockedSpeciesIds);
  const newlyUnlockedPlants: ToggleHabitResponse["newlyUnlockedPlants"] = [];
  PLANT_SPECIES_CATALOG.forEach((cand, idx) => {
    const id = idx + 1;
    if (unlockedSet.has(id) || cand.unlockType === "starter") return;
    const earned =
      (cand.unlockType === "streak" && currentStreak >= cand.unlockThreshold) ||
      (cand.unlockType === "total_completions" && totalCompletions >= cand.unlockThreshold);
    if (earned) {
      unlockedSet.add(id);
      state.unlockedSpeciesIds.push(id);
      newlyUnlockedPlants.push({
        id,
        slug: cand.slug,
        name: cand.name,
        rarity: cand.rarity,
        accentColor: cand.accentColor,
        secondaryColor: cand.secondaryColor,
      });
      state.events.unshift({
        id: `ev-${Date.now()}-u-${id}`,
        eventType: "plant_unlocked",
        title: `${cand.name} unlocked`,
        detail:
          cand.unlockType === "streak"
            ? `Earned by nurturing a ${cand.unlockThreshold}-day streak.`
            : `Awarded for reaching ${cand.unlockThreshold} total completions.`,
        speciesSlug: cand.slug,
        speciesName: cand.name,
        habitTitle: null,
        createdAt: new Date().toISOString(),
      });
    }
  });

  state.events = state.events.slice(0, 30);
  saveLocalState(state);

  return {
    habitId,
    logDate: date,
    count: nextCount,
    completed: nextCompleted,
    xpDelta,
    newlyUnlockedPlants,
    stageChanged,
    newStage: nextStage.stage,
    newStageLabel: nextStage.label,
    leveledUp,
    newLevel: lvlInfo.level,
    dailyGoalJustMet,
  };
}

export async function apiCreateHabit(payload: {
  title: string;
  description: string;
  category: HabitCategory;
  speciesId: number;
  plotIndex: number | null;
  frequencyType: FrequencyType;
  frequencyDays: number[];
  targetPerDay: number;
}): Promise<ApiResult<{ id: string }>> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch("/api/habits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) return { ok: false, error: json.error || "Could not create habit." };
    return { ok: true, data: json };
  }

  const state = loadLocalState();
  const used = new Set(state.habits.filter((h) => !h.isArchived && h.plotIndex !== null).map((h) => h.plotIndex));
  let chosenPlot = payload.plotIndex;
  if (chosenPlot === null) {
    for (let i = 0; i < GARDEN_PLOT_COUNT; i++) {
      if (!used.has(i)) {
        chosenPlot = i;
        break;
      }
    }
  }
  const id = `habit-${Date.now()}`;
  const sp = getSpeciesById(payload.speciesId);
  state.habits.push({
    id,
    title: payload.title,
    description: payload.description,
    category: payload.category,
    speciesId: payload.speciesId,
    plotIndex: chosenPlot,
    frequencyType: payload.frequencyType,
    frequencyDays: payload.frequencyDays,
    targetPerDay: payload.targetPerDay,
    color: CATEGORY_META[payload.category].color,
    isArchived: false,
    createdAt: new Date().toISOString(),
  });
  state.events.unshift({
    id: `ev-${Date.now()}-new`,
    eventType: "habit_created",
    title: `Planted ${sp.name}`,
    detail: `Started tracking "${payload.title}" in your courtyard.`,
    speciesSlug: sp.slug,
    speciesName: sp.name,
    habitTitle: payload.title,
    createdAt: new Date().toISOString(),
  });
  saveLocalState(state);
  return { ok: true, data: { id } };
}

export async function apiUpdateHabit(
  habitId: string,
  payload: Partial<{
    title: string;
    description: string;
    category: HabitCategory;
    speciesId: number;
    plotIndex: number | null;
    frequencyType: FrequencyType;
    frequencyDays: number[];
    targetPerDay: number;
  }>
): Promise<ApiResult<{ id: string }>> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch(`/api/habits/${habitId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) return { ok: false, error: json.error || "Could not update habit." };
    return { ok: true, data: json };
  }

  const state = loadLocalState();
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return { ok: false, error: "Habit not found." };

  if (payload.plotIndex !== undefined && payload.plotIndex !== null) {
    const occupant = state.habits.find(
      (h) => !h.isArchived && h.plotIndex === payload.plotIndex && h.id !== habitId
    );
    if (occupant) {
      occupant.plotIndex = habit.plotIndex;
    }
    habit.plotIndex = payload.plotIndex;
  }
  if (payload.title !== undefined) habit.title = payload.title;
  if (payload.description !== undefined) habit.description = payload.description;
  if (payload.category !== undefined) {
    habit.category = payload.category;
    habit.color = CATEGORY_META[payload.category].color;
  }
  if (payload.speciesId !== undefined) habit.speciesId = payload.speciesId;
  if (payload.frequencyType !== undefined) habit.frequencyType = payload.frequencyType;
  if (payload.frequencyDays !== undefined) habit.frequencyDays = payload.frequencyDays;
  if (payload.targetPerDay !== undefined) habit.targetPerDay = payload.targetPerDay;

  saveLocalState(state);
  return { ok: true, data: { id: habitId } };
}

export async function apiDeleteHabit(habitId: string): Promise<boolean> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch(`/api/habits/${habitId}`, { method: "DELETE" });
    return res.ok;
  }

  const state = loadLocalState();
  state.habits = state.habits.filter((h) => h.id !== habitId);
  state.logs = state.logs.filter((l) => l.habitId !== habitId);
  saveLocalState(state);
  return true;
}

export async function apiGetSettings(): Promise<ApiResult<{ profile: GardenerProfile }>> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch("/api/settings", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) return { ok: false, code: json.code, error: json.error };
    return { ok: true, data: { profile: json.profile as GardenerProfile } };
  }

  const state = loadLocalState();
  return { ok: true, data: { profile: enrichProfileLevel(state.profile) } };
}

export async function apiUpdateSettings(payload: {
  displayName: string;
  dailyGoalMode: "scheduled" | "custom";
  dailyGoalCount: number;
  weekStartsOn: 0 | 1;
  timezone: string;
}): Promise<ApiResult<{ profile: GardenerProfile }>> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) return { ok: false, error: json.error || "Could not save settings." };
    return { ok: true, data: { profile: json.profile as GardenerProfile } };
  }

  const state = loadLocalState();
  state.profile.displayName = payload.displayName;
  state.profile.dailyGoalMode = payload.dailyGoalMode;
  state.profile.dailyGoalCount = payload.dailyGoalCount;
  state.profile.weekStartsOn = payload.weekStartsOn;
  state.profile.timezone = payload.timezone;
  saveLocalState(state);
  return { ok: true, data: { profile: enrichProfileLevel(state.profile) } };
}

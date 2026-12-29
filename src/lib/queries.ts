import type { PoolClient } from "pg";
import { query, withTransaction } from "./db";
import {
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
  type FrequencyType,
  type HabitCategory,
  type PlantRarity,
  type UnlockType,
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

interface RawProfileRow {
  id: string;
  display_name: string;
  daily_goal_mode: "scheduled" | "custom";
  daily_goal_count: number;
  xp: number;
  level: number;
  week_starts_on: 0 | 1;
  timezone: string;
}

interface RawSpeciesRow {
  id: number;
  slug: string;
  name: string;
  scientific_name: string;
  rarity: PlantRarity;
  description: string;
  accent_color: string;
  secondary_color: string;
  unlock_type: UnlockType;
  unlock_threshold: number;
  sort_order: number;
  unlocked_at: string | null;
}

interface RawHabitRow {
  id: string;
  title: string;
  description: string;
  category: HabitCategory;
  species_id: number;
  species_slug: string;
  species_name: string;
  species_scientific_name: string;
  species_rarity: PlantRarity;
  species_accent_color: string;
  species_secondary_color: string;
  plot_index: number | null;
  frequency_type: FrequencyType;
  frequency_days: number[];
  target_per_day: number;
  color: string;
  is_archived: boolean;
  created_at: string;
}

interface RawLogRow {
  habit_id: string;
  log_date: string; // YYYY-MM-DD via TO_CHAR
  count: number;
  completed: boolean;
  xp_awarded: number;
}

interface RawEventRow {
  id: string;
  event_type: ActivityEvent["eventType"];
  title: string;
  detail: string;
  species_slug: string | null;
  species_name: string | null;
  habit_title: string | null;
  created_at: string;
}

async function fetchProfile(client?: PoolClient): Promise<GardenerProfile> {
  const exec = client ? client.query.bind(client) : query;
  const res = await exec<RawProfileRow>(
    `SELECT id, display_name, daily_goal_mode, daily_goal_count, xp, level, week_starts_on, timezone
     FROM gardener_profiles
     WHERE id = $1`,
    [DEFAULT_PROFILE_ID]
  );

  if (res.rows.length === 0) {
    const inserted = await exec<RawProfileRow>(
      `INSERT INTO gardener_profiles (id, display_name, daily_goal_mode, daily_goal_count, xp, level, week_starts_on, timezone)
       VALUES ($1, 'Gardener', 'scheduled', 4, 0, 1, 1, 'UTC')
       ON CONFLICT (id) DO UPDATE SET updated_at = gardener_profiles.updated_at
       RETURNING id, display_name, daily_goal_mode, daily_goal_count, xp, level, week_starts_on, timezone`,
      [DEFAULT_PROFILE_ID]
    );
    const r = inserted.rows[0];
    return enrichProfileLevel({
      id: r.id,
      displayName: r.display_name,
      dailyGoalMode: r.daily_goal_mode,
      dailyGoalCount: r.daily_goal_count,
      xp: r.xp,
      level: r.level,
      weekStartsOn: r.week_starts_on,
      timezone: r.timezone,
    });
  }

  const r = res.rows[0];
  return enrichProfileLevel({
    id: r.id,
    displayName: r.display_name,
    dailyGoalMode: r.daily_goal_mode,
    dailyGoalCount: r.daily_goal_count,
    xp: r.xp,
    level: r.level,
    weekStartsOn: r.week_starts_on,
    timezone: r.timezone,
  });
}

async function fetchRawHabitsAndLogs(client?: PoolClient) {
  const exec = client ? client.query.bind(client) : query;

  const habitsRes = await exec<RawHabitRow>(
    `SELECT
       h.id, h.title, h.description, h.category, h.species_id,
       s.slug AS species_slug,
       s.name AS species_name,
       s.scientific_name AS species_scientific_name,
       s.rarity AS species_rarity,
       s.accent_color AS species_accent_color,
       s.secondary_color AS species_secondary_color,
       h.plot_index, h.frequency_type, h.frequency_days,
       h.target_per_day, h.color, h.is_archived,
       h.created_at::text
     FROM habits h
     JOIN plant_species s ON s.id = h.species_id
     WHERE h.profile_id = $1 AND h.is_archived = FALSE
     ORDER BY h.plot_index ASC NULLS LAST, h.created_at ASC`,
    [DEFAULT_PROFILE_ID]
  );

  const logsRes = await exec<RawLogRow>(
    `SELECT
       l.habit_id,
       TO_CHAR(l.log_date, 'YYYY-MM-DD') AS log_date,
       l.count,
       l.completed,
       l.xp_awarded
     FROM habit_logs l
     WHERE l.profile_id = $1
       AND l.log_date >= (CURRENT_DATE - INTERVAL '400 days')`,
    [DEFAULT_PROFILE_ID]
  );

  const logsByHabit = new Map<string, Map<string, { completed: boolean; count: number }>>();
  let totalCompletionsAllTime = 0;

  for (const row of logsRes.rows) {
    let map = logsByHabit.get(row.habit_id);
    if (!map) {
      map = new Map();
      logsByHabit.set(row.habit_id, map);
    }
    map.set(row.log_date, { completed: row.completed, count: row.count });
    if (row.completed) totalCompletionsAllTime += 1;
  }

  return { habits: habitsRes.rows, logsByHabit, totalCompletionsAllTime };
}

function buildEnrichedHabits(
  rawHabits: RawHabitRow[],
  logsByHabit: Map<string, Map<string, { completed: boolean; count: number }>>,
  selectedDate: string,
  todayDate: string,
  weekStartsOn: 0 | 1
): HabitWithStats[] {
  return rawHabits.map((h) => {
    const map = logsByHabit.get(h.id) ?? new Map<string, { completed: boolean; count: number }>();
    const completedDates = new Set<string>();
    let totalCompletions = 0;
    for (const [dateStr, info] of map.entries()) {
      if (info.completed) {
        completedDates.add(dateStr);
        totalCompletions += 1;
      }
    }

    const frequencyDays = (h.frequency_days || [0, 1, 2, 3, 4, 5, 6]).map(Number);
    const { currentStreak, bestStreak, lastCompletedDate } = computeHabitStreaks(
      completedDates,
      frequencyDays,
      todayDate
    );

    const selectedEntry = map.get(selectedDate);
    const todayEntry = map.get(todayDate);
    const growth = computeGrowthStage(
      totalCompletions,
      lastCompletedDate,
      todayDate,
      Boolean(todayEntry?.completed)
    );

    const weekHistory = buildWeekHistory(map, frequencyDays, selectedDate, todayDate, weekStartsOn);

    return {
      id: h.id,
      title: h.title,
      description: h.description,
      category: h.category,
      speciesId: h.species_id,
      species: {
        id: h.species_id,
        slug: h.species_slug,
        name: h.species_name,
        scientificName: h.species_scientific_name,
        rarity: h.species_rarity,
        accentColor: h.species_accent_color,
        secondaryColor: h.species_secondary_color,
      },
      plotIndex: h.plot_index,
      frequencyType: h.frequency_type,
      frequencyDays,
      targetPerDay: h.target_per_day,
      color: h.color,
      isArchived: h.is_archived,
      createdAt: h.created_at,
      todayCount: selectedEntry?.count ?? 0,
      todayCompleted: Boolean(selectedEntry?.completed),
      isScheduledForSelectedDate: isScheduledOnDate(selectedDate, frequencyDays),
      currentStreak,
      bestStreak,
      totalCompletions,
      lastCompletedDate,
      growth,
      weekHistory,
    };
  });
}

async function fetchPlantsWithProgress(
  totalCompletions: number,
  bestHabitStreak: number,
  client?: PoolClient
): Promise<PlantSpecies[]> {
  const exec = client ? client.query.bind(client) : query;
  const res = await exec<RawSpeciesRow>(
    `SELECT
       s.id, s.slug, s.name, s.scientific_name, s.rarity, s.description,
       s.accent_color, s.secondary_color, s.unlock_type, s.unlock_threshold, s.sort_order,
       u.unlocked_at::text
     FROM plant_species s
     LEFT JOIN unlocked_plants u
       ON u.species_id = s.id AND u.profile_id = $1
     ORDER BY s.sort_order ASC`,
    [DEFAULT_PROFILE_ID]
  );

  return res.rows.map((r) => {
    const unlocked = Boolean(r.unlocked_at) || r.unlock_type === "starter";
    let progressCurrent = 0;
    const progressTarget = Math.max(1, r.unlock_threshold);
    if (r.unlock_type === "starter") {
      progressCurrent = 1;
    } else if (r.unlock_type === "streak") {
      progressCurrent = Math.min(progressTarget, bestHabitStreak);
    } else {
      progressCurrent = Math.min(progressTarget, totalCompletions);
    }
    const progressPct = unlocked
      ? 100
      : Math.min(100, Math.round((progressCurrent / progressTarget) * 100));

    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      scientificName: r.scientific_name,
      rarity: r.rarity,
      description: r.description,
      accentColor: r.accent_color,
      secondaryColor: r.secondary_color,
      unlockType: r.unlock_type,
      unlockThreshold: r.unlock_threshold,
      sortOrder: r.sort_order,
      unlocked,
      unlockedAt: r.unlocked_at,
      progressCurrent: unlocked ? progressTarget : progressCurrent,
      progressTarget,
      progressPct,
    };
  });
}

async function fetchRecentEvents(limit = 10): Promise<ActivityEvent[]> {
  const res = await query<RawEventRow>(
    `SELECT
       e.id, e.event_type, e.title, e.detail,
       s.slug AS species_slug,
       s.name AS species_name,
       h.title AS habit_title,
       e.created_at::text
     FROM activity_events e
     LEFT JOIN plant_species s ON s.id = e.species_id
     LEFT JOIN habits h ON h.id = e.habit_id
     WHERE e.profile_id = $1
     ORDER BY e.created_at DESC
     LIMIT $2`,
    [DEFAULT_PROFILE_ID, limit]
  );

  return res.rows.map((r) => ({
    id: r.id,
    eventType: r.event_type,
    title: r.title,
    detail: r.detail,
    speciesSlug: r.species_slug,
    speciesName: r.species_name,
    habitTitle: r.habit_title,
    createdAt: r.created_at,
  }));
}

function buildDailyTotalsMap(
  rawHabits: RawHabitRow[],
  logsByHabit: Map<string, Map<string, { completed: boolean; count: number }>>,
  profile: GardenerProfile,
  todayDate: string,
  daysBack = 180
) {
  const dailyTotals = new Map<string, { completedCount: number; targetCount: number }>();
  const start = new Date(`${todayDate}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - daysBack);

  for (let i = 0; i <= daysBack; i++) {
    const dt = new Date(start);
    dt.setUTCDate(start.getUTCDate() + i);
    const dateStr = dt.toISOString().slice(0, 10);

    let scheduledCount = 0;
    let completedCount = 0;
    for (const h of rawHabits) {
      const fdays = (h.frequency_days || [0, 1, 2, 3, 4, 5, 6]).map(Number);
      if (isScheduledOnDate(dateStr, fdays)) {
        scheduledCount += 1;
      }
      if (logsByHabit.get(h.id)?.get(dateStr)?.completed) {
        completedCount += 1;
      }
    }
    const targetCount =
      profile.dailyGoalMode === "custom"
        ? Math.min(profile.dailyGoalCount, Math.max(1, scheduledCount || profile.dailyGoalCount))
        : scheduledCount;

    dailyTotals.set(dateStr, { completedCount, targetCount });
  }
  return dailyTotals;
}

export async function getDashboardData(requestedDate?: string | null): Promise<DashboardPayload> {
  const profile = await fetchProfile();
  const todayDate = getTodayDateForTimezone(profile.timezone);
  const selectedDate = requestedDate && isValidDateStr(requestedDate) ? requestedDate : todayDate;

  const { habits: rawHabits, logsByHabit, totalCompletionsAllTime } = await fetchRawHabitsAndLogs();
  const habits = buildEnrichedHabits(rawHabits, logsByHabit, selectedDate, todayDate, profile.weekStartsOn);

  const scheduledForDate = habits.filter((h) => h.isScheduledForSelectedDate).length;
  const completedForDate = habits.filter((h) => h.todayCompleted).length;
  const targetForDate =
    profile.dailyGoalMode === "custom"
      ? Math.max(1, Math.min(profile.dailyGoalCount, Math.max(rawHabits.length, 1)))
      : Math.max(scheduledForDate, rawHabits.length > 0 ? 1 : 0);

  const dailyTotals = buildDailyTotalsMap(rawHabits, logsByHabit, profile, todayDate, 180);
  const { gardenStreak, bestGardenStreak } = computeGardenStreaks(dailyTotals, todayDate);

  const longestStreak = habits.reduce((max, h) => Math.max(max, h.bestStreak), 0);
  const bloomingCount = habits.filter((h) => h.growth.stageIndex >= 3).length;

  const plants = await fetchPlantsWithProgress(totalCompletionsAllTime, longestStreak);
  const recentEvents = await fetchRecentEvents(8);

  const progressPct =
    targetForDate > 0 ? Math.min(100, Math.round((completedForDate / targetForDate) * 100)) : 0;

  return {
    dbConnected: true,
    selectedDate,
    todayDate,
    profile,
    dailyGoal: {
      date: selectedDate,
      completedCount: completedForDate,
      targetCount: targetForDate,
      scheduledCount: scheduledForDate,
      progressPct,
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
      bloomingCount,
    },
    recentEvents,
  };
}

export async function getPlantsData(): Promise<{
  dbConnected: true;
  plants: PlantSpecies[];
  stats: { totalCompletions: number; longestStreak: number; unlockedCount: number; totalCount: number };
}> {
  const profile = await fetchProfile();
  const todayDate = getTodayDateForTimezone(profile.timezone);
  const { habits: rawHabits, logsByHabit, totalCompletionsAllTime } = await fetchRawHabitsAndLogs();
  const habits = buildEnrichedHabits(rawHabits, logsByHabit, todayDate, todayDate, profile.weekStartsOn);
  const longestStreak = habits.reduce((max, h) => Math.max(max, h.bestStreak), 0);
  const plants = await fetchPlantsWithProgress(totalCompletionsAllTime, longestStreak);

  return {
    dbConnected: true,
    plants,
    stats: {
      totalCompletions: totalCompletionsAllTime,
      longestStreak,
      unlockedCount: plants.filter((p) => p.unlocked).length,
      totalCount: plants.length,
    },
  };
}

export async function getProgressData(): Promise<ProgressPayload> {
  const profile = await fetchProfile();
  const todayDate = getTodayDateForTimezone(profile.timezone);
  const { habits: rawHabits, logsByHabit, totalCompletionsAllTime } = await fetchRawHabitsAndLogs();
  const habits = buildEnrichedHabits(rawHabits, logsByHabit, todayDate, todayDate, profile.weekStartsOn);

  const dailyTotals = buildDailyTotalsMap(rawHabits, logsByHabit, profile, todayDate, 180);
  const { gardenStreak, bestGardenStreak } = computeGardenStreaks(dailyTotals, todayDate);

  const heatmapSource = new Map<string, { completed: number; scheduled: number }>();
  for (const [dateStr, entry] of dailyTotals.entries()) {
    let scheduled = 0;
    for (const h of rawHabits) {
      if (isScheduledOnDate(dateStr, (h.frequency_days || [0, 1, 2, 3, 4, 5, 6]).map(Number))) {
        scheduled += 1;
      }
    }
    heatmapSource.set(dateStr, { completed: entry.completedCount, scheduled });
  }
  const heatmap = buildHeatmapDays(heatmapSource, todayDate, 84);

  // 30-day completion rate
  let completed30 = 0;
  let scheduled30 = 0;
  let activeDays30d = 0;
  const last30 = heatmap.slice(-30);
  for (const d of last30) {
    completed30 += d.completedCount;
    scheduled30 += d.totalScheduled;
    if (d.completedCount > 0) activeDays30d += 1;
  }
  const completionRate30d =
    scheduled30 > 0 ? Math.min(100, Math.round((completed30 / scheduled30) * 100)) : 0;

  // Category breakdown
  const catAgg = new Map<HabitCategory, { completions: number; habitCount: number }>();
  for (const h of habits) {
    const prev = catAgg.get(h.category) ?? { completions: 0, habitCount: 0 };
    catAgg.set(h.category, {
      completions: prev.completions + h.totalCompletions,
      habitCount: prev.habitCount + 1,
    });
  }
  const totalCatCompletions = Math.max(
    1,
    Array.from(catAgg.values()).reduce((sum, v) => sum + v.completions, 0)
  );
  const categoryBreakdown = Array.from(catAgg.entries())
    .map(([category, v]) => ({
      category,
      label: CATEGORY_META[category].label,
      color: CATEGORY_META[category].color,
      completions: v.completions,
      habitCount: v.habitCount,
      pct: Math.round((v.completions / totalCatCompletions) * 100),
    }))
    .sort((a, b) => b.completions - a.completions);

  const habitLeaderboard = [...habits]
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
    }));

  const recentEvents = await fetchRecentEvents(15);

  return {
    dbConnected: true,
    todayDate,
    profile,
    summary: {
      totalCompletions: totalCompletionsAllTime,
      completionRate30d,
      gardenStreak,
      bestGardenStreak,
      longestHabitStreak: habits.reduce((max, h) => Math.max(max, h.bestStreak), 0),
      activeDays30d,
      xp: profile.xp,
      level: profile.level,
    },
    heatmap,
    categoryBreakdown,
    habitLeaderboard,
    recentEvents,
  };
}

export async function createHabit(input: {
  title: string;
  description?: string;
  category: HabitCategory;
  speciesId: number;
  plotIndex?: number | null;
  frequencyType: FrequencyType;
  frequencyDays?: number[];
  targetPerDay?: number;
  color?: string;
}) {
  return withTransaction(async (client) => {
    await fetchProfile(client);

    // Ensure species exists and is unlocked
    const spRes = await client.query<{ id: number; name: string; unlock_type: string; unlocked_at: string | null }>(
      `SELECT s.id, s.name, s.unlock_type, u.unlocked_at::text
       FROM plant_species s
       LEFT JOIN unlocked_plants u ON u.species_id = s.id AND u.profile_id = $1
       WHERE s.id = $2`,
      [DEFAULT_PROFILE_ID, input.speciesId]
    );
    if (spRes.rows.length === 0) {
      throw new Error("SPECIES_NOT_FOUND");
    }
    const sp = spRes.rows[0];
    if (sp.unlock_type !== "starter" && !sp.unlocked_at) {
      throw new Error("SPECIES_LOCKED");
    }

    // Determine plot index
    const usedRes = await client.query<{ plot_index: number }>(
      `SELECT plot_index FROM habits
       WHERE profile_id = $1 AND is_archived = FALSE AND plot_index IS NOT NULL`,
      [DEFAULT_PROFILE_ID]
    );
    const usedPlots = new Set(usedRes.rows.map((r) => Number(r.plot_index)));

    let chosenPlot: number | null = input.plotIndex ?? null;
    if (chosenPlot !== null) {
      if (usedPlots.has(chosenPlot)) {
        throw new Error("PLOT_OCCUPIED");
      }
    } else {
      for (let i = 0; i < GARDEN_PLOT_COUNT; i++) {
        if (!usedPlots.has(i)) {
          chosenPlot = i;
          break;
        }
      }
    }

    let frequencyDays = input.frequencyDays;
    if (!frequencyDays || frequencyDays.length === 0) {
      frequencyDays =
        input.frequencyType === "weekdays" ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
    }

    const color = input.color ?? CATEGORY_META[input.category].color;

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO habits (
         profile_id, title, description, category, species_id, plot_index,
         frequency_type, frequency_days, target_per_day, color
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::smallint[], $9, $10)
       RETURNING id`,
      [
        DEFAULT_PROFILE_ID,
        input.title,
        input.description ?? "",
        input.category,
        input.speciesId,
        chosenPlot,
        input.frequencyType,
        frequencyDays,
        input.targetPerDay ?? 1,
        color,
      ]
    );

    const habitId = inserted.rows[0].id;
    await client.query(
      `INSERT INTO activity_events (profile_id, event_type, title, detail, species_id, habit_id)
       VALUES ($1, 'habit_created', $2, $3, $4, $5)`,
      [
        DEFAULT_PROFILE_ID,
        `Planted ${sp.name}`,
        `Started tracking "${input.title}" in your courtyard.`,
        input.speciesId,
        habitId,
      ]
    );

    return { id: habitId, plotIndex: chosenPlot };
  });
}

export async function updateHabit(
  habitId: string,
  input: {
    title?: string;
    description?: string;
    category?: HabitCategory;
    speciesId?: number;
    plotIndex?: number | null;
    frequencyType?: FrequencyType;
    frequencyDays?: number[];
    targetPerDay?: number;
    isArchived?: boolean;
  }
) {
  return withTransaction(async (client) => {
    const existing = await client.query<{ id: string; plot_index: number | null }>(
      `SELECT id, plot_index FROM habits WHERE id = $1 AND profile_id = $2`,
      [habitId, DEFAULT_PROFILE_ID]
    );
    if (existing.rows.length === 0) {
      throw new Error("HABIT_NOT_FOUND");
    }

    if (input.speciesId !== undefined) {
      const spRes = await client.query<{ unlock_type: string; unlocked_at: string | null }>(
        `SELECT s.unlock_type, u.unlocked_at::text
         FROM plant_species s
         LEFT JOIN unlocked_plants u ON u.species_id = s.id AND u.profile_id = $1
         WHERE s.id = $2`,
        [DEFAULT_PROFILE_ID, input.speciesId]
      );
      if (spRes.rows.length === 0) throw new Error("SPECIES_NOT_FOUND");
      if (spRes.rows[0].unlock_type !== "starter" && !spRes.rows[0].unlocked_at) {
        throw new Error("SPECIES_LOCKED");
      }
    }

    // If moving to an occupied plot, swap the two habits cleanly so arranging the garden feels effortless!
    if (input.plotIndex !== undefined && input.plotIndex !== null) {
      const occupant = await client.query<{ id: string }>(
        `SELECT id FROM habits
         WHERE profile_id = $1 AND is_archived = FALSE AND plot_index = $2 AND id <> $3`,
        [DEFAULT_PROFILE_ID, input.plotIndex, habitId]
      );
      if (occupant.rows.length > 0) {
        const previousPlot = existing.rows[0].plot_index;
        await client.query(`UPDATE habits SET plot_index = NULL WHERE id = $1`, [habitId]);
        await client.query(`UPDATE habits SET plot_index = $2, updated_at = NOW() WHERE id = $1`, [
          occupant.rows[0].id,
          previousPlot,
        ]);
      }
    }

    const sets: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (input.title !== undefined) {
      sets.push(`title = $${idx++}`);
      values.push(input.title);
    }
    if (input.description !== undefined) {
      sets.push(`description = $${idx++}`);
      values.push(input.description);
    }
    if (input.category !== undefined) {
      sets.push(`category = $${idx++}`);
      values.push(input.category);
      sets.push(`color = $${idx++}`);
      values.push(CATEGORY_META[input.category].color);
    }
    if (input.speciesId !== undefined) {
      sets.push(`species_id = $${idx++}`);
      values.push(input.speciesId);
    }
    if (input.plotIndex !== undefined) {
      sets.push(`plot_index = $${idx++}`);
      values.push(input.plotIndex);
    }
    if (input.frequencyType !== undefined) {
      sets.push(`frequency_type = $${idx++}`);
      values.push(input.frequencyType);
    }
    if (input.frequencyDays !== undefined) {
      sets.push(`frequency_days = $${idx++}::smallint[]`);
      values.push(input.frequencyDays);
    }
    if (input.targetPerDay !== undefined) {
      sets.push(`target_per_day = $${idx++}`);
      values.push(input.targetPerDay);
    }
    if (input.isArchived !== undefined) {
      sets.push(`is_archived = $${idx++}`);
      values.push(input.isArchived);
    }

    if (sets.length > 0) {
      sets.push(`updated_at = NOW()`);
      values.push(habitId, DEFAULT_PROFILE_ID);
      await client.query(
        `UPDATE habits SET ${sets.join(", ")} WHERE id = $${idx++} AND profile_id = $${idx}`,
        values
      );
    }

    return { id: habitId };
  });
}

export async function deleteHabit(habitId: string) {
  const res = await query(
    `DELETE FROM habits WHERE id = $1 AND profile_id = $2 RETURNING id`,
    [habitId, DEFAULT_PROFILE_ID]
  );
  if (res.rows.length === 0) {
    throw new Error("HABIT_NOT_FOUND");
  }
  return { deleted: true };
}

export async function toggleHabitLog(
  habitId: string,
  input: {
    date: string;
    action: "toggle" | "increment" | "decrement" | "set";
    count?: number;
    note?: string;
  }
): Promise<ToggleHabitResponse> {
  return withTransaction(async (client) => {
    const profile = await fetchProfile(client);
    const todayDate = getTodayDateForTimezone(profile.timezone);

    const habitRes = await client.query<{
      id: string;
      title: string;
      target_per_day: number;
      frequency_days: number[];
      species_id: number;
      species_name: string;
    }>(
      `SELECT h.id, h.title, h.target_per_day, h.frequency_days, h.species_id, s.name AS species_name
       FROM habits h
       JOIN plant_species s ON s.id = h.species_id
       WHERE h.id = $1 AND h.profile_id = $2 AND h.is_archived = FALSE`,
      [habitId, DEFAULT_PROFILE_ID]
    );
    if (habitRes.rows.length === 0) {
      throw new Error("HABIT_NOT_FOUND");
    }
    const habit = habitRes.rows[0];

    // Check previous state across all logs for this habit to detect stage-up
    const prevHabitLogs = await client.query<{ log_date: string; completed: boolean }>(
      `SELECT TO_CHAR(log_date, 'YYYY-MM-DD') AS log_date, completed
       FROM habit_logs WHERE habit_id = $1`,
      [habitId]
    );
    const prevCompletedCount = prevHabitLogs.rows.filter((r) => r.completed).length;
    const prevStage = computeGrowthStage(prevCompletedCount, null, todayDate, false);

    // Check current log for target date
    const existingRes = await client.query<{ count: number; completed: boolean; xp_awarded: number }>(
      `SELECT count, completed, xp_awarded FROM habit_logs
       WHERE habit_id = $1 AND log_date = $2::date`,
      [habitId, input.date]
    );
    const prevCount = existingRes.rows[0]?.count ?? 0;
    const prevCompleted = Boolean(existingRes.rows[0]?.completed);
    const prevXpAwarded = existingRes.rows[0]?.xp_awarded ?? 0;

    // Check daily goal status before toggle
    const dayCompletedBeforeRes = await client.query<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt FROM habit_logs
       WHERE profile_id = $1 AND log_date = $2::date AND completed = TRUE`,
      [DEFAULT_PROFILE_ID, input.date]
    );
    const activeHabitsRes = await client.query<{ id: string; frequency_days: number[] }>(
      `SELECT id, frequency_days FROM habits WHERE profile_id = $1 AND is_archived = FALSE`,
      [DEFAULT_PROFILE_ID]
    );
    const scheduledToday = activeHabitsRes.rows.filter((h) =>
      isScheduledOnDate(input.date, (h.frequency_days || [0, 1, 2, 3, 4, 5, 6]).map(Number))
    ).length;
    const dailyGoalTarget =
      profile.dailyGoalMode === "custom"
        ? Math.max(1, Math.min(profile.dailyGoalCount, Math.max(activeHabitsRes.rows.length, 1)))
        : Math.max(scheduledToday, activeHabitsRes.rows.length > 0 ? 1 : 0);
    const dayCompletedBefore = dayCompletedBeforeRes.rows[0].cnt;

    let nextCount = prevCount;
    if (input.action === "toggle") {
      nextCount = prevCompleted ? 0 : habit.target_per_day;
    } else if (input.action === "increment") {
      nextCount = Math.min(habit.target_per_day, prevCount + 1);
    } else if (input.action === "decrement") {
      nextCount = Math.max(0, prevCount - 1);
    } else if (input.action === "set") {
      nextCount = Math.max(0, Math.min(habit.target_per_day, input.count ?? 0));
    }

    const nextCompleted = nextCount >= habit.target_per_day;

    // Calculate XP delta cleanly
    let nextXpAwarded = 0;
    let bonusXp = 0;
    let dailyGoalJustMet = false;

    const updatedCompletedDates = new Set(
      prevHabitLogs.rows.filter((r) => r.completed).map((r) => r.log_date)
    );
    if (nextCompleted) updatedCompletedDates.add(input.date);
    else updatedCompletedDates.delete(input.date);

    const { currentStreak } = computeHabitStreaks(
      updatedCompletedDates,
      (habit.frequency_days || [0, 1, 2, 3, 4, 5, 6]).map(Number),
      todayDate
    );

    if (nextCompleted) {
      nextXpAwarded = XP_PER_COMPLETION;
      if (!prevCompleted) {
        if (currentStreak > 0 && currentStreak % 7 === 0) {
          bonusXp += XP_STREAK_WEEK_BONUS;
        }
        const dayCompletedAfter = dayCompletedBefore + 1;
        if (dailyGoalTarget > 0 && dayCompletedBefore < dailyGoalTarget && dayCompletedAfter >= dailyGoalTarget) {
          dailyGoalJustMet = true;
          bonusXp += XP_DAILY_GOAL_BONUS;
        }
      }
    }

    const xpDelta = nextXpAwarded - prevXpAwarded + bonusXp;

    // Upsert log row
    await client.query(
      `INSERT INTO habit_logs (habit_id, profile_id, log_date, count, completed, xp_awarded, note, completed_at, updated_at)
       VALUES ($1, $2, $3::date, $4, $5, $6, COALESCE($7, ''), CASE WHEN $5 THEN NOW() ELSE NULL END, NOW())
       ON CONFLICT (habit_id, log_date) DO UPDATE SET
         count = EXCLUDED.count,
         completed = EXCLUDED.completed,
         xp_awarded = EXCLUDED.xp_awarded,
         note = CASE WHEN $7 IS NULL THEN habit_logs.note ELSE $7 END,
         completed_at = CASE WHEN EXCLUDED.completed THEN COALESCE(habit_logs.completed_at, NOW()) ELSE NULL END,
         updated_at = NOW()`,
      [
        habitId,
        DEFAULT_PROFILE_ID,
        input.date,
        nextCount,
        nextCompleted,
        nextXpAwarded,
        input.note ?? null,
      ]
    );

    // Stage change detection
    const newTotalForHabit = updatedCompletedDates.size;
    const nextStage = computeGrowthStage(newTotalForHabit, input.date, todayDate, nextCompleted);
    const stageChanged = nextCompleted && !prevCompleted && nextStage.stageIndex > prevStage.stageIndex;

    if (stageChanged) {
      await client.query(
        `INSERT INTO activity_events (profile_id, event_type, title, detail, species_id, habit_id)
         VALUES ($1, 'stage_up', $2, $3, $4, $5)`,
        [
          DEFAULT_PROFILE_ID,
          `${habit.species_name} reached ${nextStage.label}`,
          `"${habit.title}" grew into its ${nextStage.label.toLowerCase()} stage.`,
          habit.species_id,
          habitId,
        ]
      );
    }

    if (dailyGoalJustMet) {
      await client.query(
        `INSERT INTO activity_events (profile_id, event_type, title, detail)
         VALUES ($1, 'goal_met', 'Golden Hour unlocked', $2)`,
        [DEFAULT_PROFILE_ID, `Completed all ${dailyGoalTarget} daily goal habits (+${XP_DAILY_GOAL_BONUS} Sun Dew).`]
      );
    }

    // Update profile XP & Level
    const nextXp = Math.max(0, profile.xp + xpDelta);
    const lvlInfo = computeLevelFromXp(nextXp);
    const leveledUp = lvlInfo.level > profile.level;

    await client.query(
      `UPDATE gardener_profiles SET xp = $2, level = $3, updated_at = NOW() WHERE id = $1`,
      [DEFAULT_PROFILE_ID, nextXp, lvlInfo.level]
    );

    if (leveledUp) {
      await client.query(
        `INSERT INTO activity_events (profile_id, event_type, title, detail)
         VALUES ($1, 'level_up', $2, $3)`,
        [
          DEFAULT_PROFILE_ID,
          `Reached Gardener Level ${lvlInfo.level}`,
          `Your steady care keeps the conservatory thriving.`,
        ]
      );
    }

    // Check newly unlockable plant species
    const totalRes = await client.query<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt FROM habit_logs WHERE profile_id = $1 AND completed = TRUE`,
      [DEFAULT_PROFILE_ID]
    );
    const totalCompletions = totalRes.rows[0].cnt;

    const lockedRes = await client.query<{
      id: number;
      slug: string;
      name: string;
      rarity: PlantRarity;
      accent_color: string;
      secondary_color: string;
      unlock_type: UnlockType;
      unlock_threshold: number;
    }>(
      `SELECT s.id, s.slug, s.name, s.rarity, s.accent_color, s.secondary_color, s.unlock_type, s.unlock_threshold
       FROM plant_species s
       LEFT JOIN unlocked_plants u ON u.species_id = s.id AND u.profile_id = $1
       WHERE u.id IS NULL AND s.unlock_type <> 'starter'
       ORDER BY s.sort_order ASC`,
      [DEFAULT_PROFILE_ID]
    );

    const newlyUnlockedPlants: ToggleHabitResponse["newlyUnlockedPlants"] = [];
    for (const sp of lockedRes.rows) {
      const earned =
        (sp.unlock_type === "streak" && currentStreak >= sp.unlock_threshold) ||
        (sp.unlock_type === "total_completions" && totalCompletions >= sp.unlock_threshold);

      if (earned) {
        const ins = await client.query(
          `INSERT INTO unlocked_plants (profile_id, species_id)
           VALUES ($1, $2)
           ON CONFLICT (profile_id, species_id) DO NOTHING
           RETURNING id`,
          [DEFAULT_PROFILE_ID, sp.id]
        );
        if (ins.rows.length > 0) {
          newlyUnlockedPlants.push({
            id: sp.id,
            slug: sp.slug,
            name: sp.name,
            rarity: sp.rarity,
            accentColor: sp.accent_color,
            secondaryColor: sp.secondary_color,
          });
          await client.query(
            `INSERT INTO activity_events (profile_id, event_type, title, detail, species_id)
             VALUES ($1, 'plant_unlocked', $2, $3, $4)`,
            [
              DEFAULT_PROFILE_ID,
              `${sp.name} unlocked`,
              sp.unlock_type === "streak"
                ? `Earned by nurturing a ${sp.unlock_threshold}-day streak.`
                : `Awarded for reaching ${sp.unlock_threshold} total completions.`,
              sp.id,
            ]
          );
        }
      }
    }

    return {
      habitId,
      logDate: input.date,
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
  });
}

export async function getSettingsData(): Promise<GardenerProfile> {
  return fetchProfile();
}

export async function updateSettingsData(input: {
  displayName?: string;
  dailyGoalMode?: "scheduled" | "custom";
  dailyGoalCount?: number;
  weekStartsOn?: 0 | 1;
  timezone?: string;
}): Promise<GardenerProfile> {
  await fetchProfile();

  const sets: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  if (input.displayName !== undefined) {
    sets.push(`display_name = $${idx++}`);
    values.push(input.displayName);
  }
  if (input.dailyGoalMode !== undefined) {
    sets.push(`daily_goal_mode = $${idx++}`);
    values.push(input.dailyGoalMode);
  }
  if (input.dailyGoalCount !== undefined) {
    sets.push(`daily_goal_count = $${idx++}`);
    values.push(input.dailyGoalCount);
  }
  if (input.weekStartsOn !== undefined) {
    sets.push(`week_starts_on = $${idx++}`);
    values.push(input.weekStartsOn);
  }
  if (input.timezone !== undefined) {
    sets.push(`timezone = $${idx++}`);
    values.push(input.timezone);
  }

  if (sets.length > 0) {
    sets.push(`updated_at = NOW()`);
    values.push(DEFAULT_PROFILE_ID);
    await query(
      `UPDATE gardener_profiles SET ${sets.join(", ")} WHERE id = $${idx}`,
      values
    );
  }

  return fetchProfile();
}

import { DAY_LABELS, type GrowthStageKey } from "./plants-catalog";
import type { GardenerProfile, GrowthInfo, HeatmapDay, WeekDayStatus } from "./types";

export const XP_PER_COMPLETION = 15;
export const XP_DAILY_GOAL_BONUS = 25;
export const XP_STREAK_WEEK_BONUS = 20;

export const GROWTH_STAGES: Array<{
  key: GrowthStageKey;
  label: string;
  minCompletions: number;
  description: string;
}> = [
  { key: "seed", label: "Seed", minCompletions: 0, description: "Planted in warm soil, waiting for its first drop." },
  { key: "sprout", label: "Sprout", minCompletions: 1, description: "Tender cotyledons breaking through the earth." },
  { key: "seedling", label: "Seedling", minCompletions: 3, description: "Strong stems and buds gathering morning sun." },
  { key: "blooming", label: "Blooming", minCompletions: 7, description: "Vibrant blossoms opening across the plot." },
  { key: "flourishing", label: "Flourishing", minCompletions: 14, description: "Radiant full growth crowned in golden dew." },
];

export function isValidDateStr(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Formats a local Date as YYYY-MM-DD */
export function formatDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parses YYYY-MM-DD into a UTC noon Date to avoid DST/timezone drift */
export function parseDateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
}

export function addDays(dateStr: string, deltaDays: number): string {
  const dt = parseDateUTC(dateStr);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const a = parseDateUTC(fromDateStr).getTime();
  const b = parseDateUTC(toDateStr).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function getDayOfWeek(dateStr: string): number {
  return parseDateUTC(dateStr).getUTCDay();
}

export function getTodayDateForTimezone(timezone?: string): string {
  const tz = timezone && timezone.trim() ? timezone.trim() : "UTC";
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = formatter.formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to UTC
  }
  return new Date().toISOString().slice(0, 10);
}

export function formatReadableDate(dateStr: string): string {
  const dt = parseDateUTC(dateStr);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export function isScheduledOnDate(dateStr: string, frequencyDays: number[]): boolean {
  if (!frequencyDays || frequencyDays.length === 0) return true;
  return frequencyDays.includes(getDayOfWeek(dateStr));
}

export function computeGrowthStage(
  totalCompletions: number,
  lastCompletedDate: string | null,
  todayDate: string,
  completedToday: boolean
): GrowthInfo {
  const safeCount = Math.max(0, Math.floor(totalCompletions));
  let stageIndex = 0;
  for (let i = GROWTH_STAGES.length - 1; i >= 0; i--) {
    if (safeCount >= GROWTH_STAGES[i].minCompletions) {
      stageIndex = i;
      break;
    }
  }
  const current = GROWTH_STAGES[stageIndex];
  const next = stageIndex < GROWTH_STAGES.length - 1 ? GROWTH_STAGES[stageIndex + 1] : null;
  const nextThreshold = next ? next.minCompletions : null;
  const progressPct = next
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((safeCount - current.minCompletions) / (next.minCompletions - current.minCompletions)) *
              100
          )
        )
      )
    : 100;

  const daysSinceLastWater = lastCompletedDate ? diffDays(lastCompletedDate, todayDate) : null;
  const isThirsty =
    safeCount > 0 && !completedToday && daysSinceLastWater !== null && daysSinceLastWater >= 2;

  return {
    stage: current.key,
    stageIndex,
    label: current.label,
    completions: safeCount,
    nextThreshold,
    progressPct,
    isThirsty,
    daysSinceLastWater,
  };
}

export function computeLevelFromXp(xp: number): {
  level: number;
  levelXpCurrent: number;
  levelXpNext: number;
  levelProgressPct: number;
} {
  let remaining = Math.max(0, Math.floor(xp));
  let level = 1;
  let needed = 100;
  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = 100 + (level - 1) * 40;
  }
  return {
    level,
    levelXpCurrent: remaining,
    levelXpNext: needed,
    levelProgressPct: Math.min(100, Math.round((remaining / needed) * 100)),
  };
}

export function enrichProfileLevel(
  base: Omit<GardenerProfile, "levelXpCurrent" | "levelXpNext" | "levelProgressPct">
): GardenerProfile {
  const lvl = computeLevelFromXp(base.xp);
  return {
    ...base,
    level: lvl.level,
    levelXpCurrent: lvl.levelXpCurrent,
    levelXpNext: lvl.levelXpNext,
    levelProgressPct: lvl.levelProgressPct,
  };
}

/**
 * Computes current streak and best streak for a single habit respecting scheduled days.
 * Unscheduled days are skipped without breaking the streak; completing on an unscheduled
 * day counts as a bonus increment.
 */
export function computeHabitStreaks(
  completedDates: Set<string>,
  frequencyDays: number[],
  todayDate: string,
  lookbackDays = 365
): { currentStreak: number; bestStreak: number; lastCompletedDate: string | null } {
  let lastCompletedDate: string | null = null;
  for (const d of completedDates) {
    if (d <= todayDate && (!lastCompletedDate || d > lastCompletedDate)) {
      lastCompletedDate = d;
    }
  }

  // Current streak walking backward from today
  let currentStreak = 0;
  for (let offset = 0; offset <= lookbackDays; offset++) {
    const dateStr = addDays(todayDate, -offset);
    const completed = completedDates.has(dateStr);
    const scheduled = isScheduledOnDate(dateStr, frequencyDays);

    if (completed) {
      currentStreak += 1;
      continue;
    }

    if (offset === 0) {
      // Today isn't finished yet — keep streak alive until tomorrow
      continue;
    }

    if (!scheduled) {
      // Rest day according to habit schedule
      continue;
    }

    break;
  }

  // Best streak walking forward over sorted range
  const startDate = addDays(todayDate, -lookbackDays);
  let bestStreak = 0;
  let run = 0;
  for (let offset = 0; offset <= lookbackDays; offset++) {
    const dateStr = addDays(startDate, offset);
    const completed = completedDates.has(dateStr);
    const scheduled = isScheduledOnDate(dateStr, frequencyDays);

    if (completed) {
      run += 1;
      if (run > bestStreak) bestStreak = run;
    } else if (scheduled && dateStr < todayDate) {
      run = 0;
    }
  }

  if (currentStreak > bestStreak) bestStreak = currentStreak;

  return { currentStreak, bestStreak, lastCompletedDate };
}

export function buildWeekHistory(
  completedMap: Map<string, { completed: boolean; count: number }>,
  frequencyDays: number[],
  referenceDate: string,
  todayDate: string,
  weekStartsOn: 0 | 1 = 1
): WeekDayStatus[] {
  const dow = getDayOfWeek(referenceDate);
  const diffToStart = (dow - weekStartsOn + 7) % 7;
  const weekStart = addDays(referenceDate, -diffToStart);

  const days: WeekDayStatus[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    const entry = completedMap.get(date);
    days.push({
      date,
      label: DAY_LABELS[getDayOfWeek(date)],
      scheduled: isScheduledOnDate(date, frequencyDays),
      completed: Boolean(entry?.completed),
      count: entry?.count ?? 0,
      isToday: date === todayDate,
      isFuture: date > todayDate,
    });
  }
  return days;
}

export function computeGardenMood(
  completedCount: number,
  targetCount: number
): "dawn" | "morning" | "sunlit" | "golden" {
  if (targetCount <= 0) return "morning";
  if (completedCount >= targetCount) return "golden";
  const ratio = completedCount / targetCount;
  if (ratio === 0) return "dawn";
  if (ratio < 0.5) return "morning";
  return "sunlit";
}

export function computeGardenStreaks(
  dailyTotals: Map<string, { completedCount: number; targetCount: number }>,
  todayDate: string,
  lookbackDays = 180
): { gardenStreak: number; bestGardenStreak: number } {
  let gardenStreak = 0;
  for (let offset = 0; offset <= lookbackDays; offset++) {
    const dateStr = addDays(todayDate, -offset);
    const row = dailyTotals.get(dateStr);
    const met = Boolean(row && row.targetCount > 0 && row.completedCount >= row.targetCount);
    if (met) {
      gardenStreak += 1;
    } else if (offset === 0) {
      continue;
    } else {
      break;
    }
  }

  let bestGardenStreak = 0;
  let run = 0;
  const startDate = addDays(todayDate, -lookbackDays);
  for (let offset = 0; offset <= lookbackDays; offset++) {
    const dateStr = addDays(startDate, offset);
    const row = dailyTotals.get(dateStr);
    const met = Boolean(row && row.targetCount > 0 && row.completedCount >= row.targetCount);
    if (met) {
      run += 1;
      if (run > bestGardenStreak) bestGardenStreak = run;
    } else if (dateStr < todayDate) {
      run = 0;
    }
  }
  if (gardenStreak > bestGardenStreak) bestGardenStreak = gardenStreak;

  return { gardenStreak, bestGardenStreak };
}

export function computeHeatmapIntensity(completed: number, scheduled: number): 0 | 1 | 2 | 3 | 4 {
  if (completed <= 0) return 0;
  if (scheduled <= 0) return completed >= 2 ? 4 : 2;
  const ratio = completed / scheduled;
  if (ratio >= 1) return 4;
  if (ratio >= 0.7) return 3;
  if (ratio >= 0.4) return 2;
  return 1;
}

export function buildHeatmapDays(
  dayCounts: Map<string, { completed: number; scheduled: number }>,
  todayDate: string,
  days = 84
): HeatmapDay[] {
  const result: HeatmapDay[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(todayDate, -i);
    const stats = dayCounts.get(date) ?? { completed: 0, scheduled: 0 };
    result.push({
      date,
      completedCount: stats.completed,
      totalScheduled: stats.scheduled,
      intensity: computeHeatmapIntensity(stats.completed, stats.scheduled),
    });
  }
  return result;
}

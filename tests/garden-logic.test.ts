import assert from "node:assert/strict";
import test from "node:test";
import {
  addDays,
  buildHeatmapDays,
  buildWeekHistory,
  computeGardenMood,
  computeGardenStreaks,
  computeGrowthStage,
  computeHabitStreaks,
  computeLevelFromXp,
} from "../src/lib/garden-logic";

test("computeGrowthStage progresses across all 5 botanical stages", () => {
  assert.equal(computeGrowthStage(0, null, "2026-12-29", false).stage, "seed");
  assert.equal(computeGrowthStage(1, "2026-12-29", "2026-12-29", true).stage, "sprout");
  assert.equal(computeGrowthStage(3, "2026-12-29", "2026-12-29", true).stage, "seedling");
  assert.equal(computeGrowthStage(7, "2026-12-29", "2026-12-29", true).stage, "blooming");
  const max = computeGrowthStage(18, "2026-12-29", "2026-12-29", true);
  assert.equal(max.stage, "flourishing");
  assert.equal(max.nextThreshold, null);
  assert.equal(max.progressPct, 100);
});

test("computeGrowthStage detects thirsty state after 2+ unwatered days without losing progress", () => {
  const thirsty = computeGrowthStage(8, "2026-12-26", "2026-12-29", false);
  assert.equal(thirsty.stage, "blooming");
  assert.equal(thirsty.isThirsty, true);
  assert.equal(thirsty.daysSinceLastWater, 3);

  const watered = computeGrowthStage(9, "2026-12-29", "2026-12-29", true);
  assert.equal(watered.isThirsty, false);
});

test("computeHabitStreaks preserves streak before today is completed and skips rest days", () => {
  const today = "2026-12-29"; // Tuesday (2)
  const completed = new Set([
    addDays(today, -1), // Mon
    addDays(today, -4), // Fri
    addDays(today, -5), // Thu
  ]);
  // Weekdays only (Mon-Fri)
  const weekdays = [1, 2, 3, 4, 5];
  const { currentStreak, bestStreak } = computeHabitStreaks(completed, weekdays, today, 30);
  assert.equal(currentStreak, 3);
  assert.equal(bestStreak, 3);

  // Completing today increments to 4
  completed.add(today);
  assert.equal(computeHabitStreaks(completed, weekdays, today, 30).currentStreak, 4);
});

test("computeLevelFromXp scales smoothly upward", () => {
  assert.equal(computeLevelFromXp(0).level, 1);
  assert.equal(computeLevelFromXp(99).level, 1);
  const lvl2 = computeLevelFromXp(100);
  assert.equal(lvl2.level, 2);
  assert.equal(lvl2.levelXpCurrent, 0);
  assert.equal(lvl2.levelXpNext, 140);
  assert.equal(computeLevelFromXp(240).level, 3);
});

test("computeGardenMood reflects completion ratio", () => {
  assert.equal(computeGardenMood(0, 4), "dawn");
  assert.equal(computeGardenMood(1, 4), "morning");
  assert.equal(computeGardenMood(3, 4), "sunlit");
  assert.equal(computeGardenMood(4, 4), "golden");
});

test("computeGardenStreaks counts consecutive goal-met days", () => {
  const today = "2026-12-29";
  const map = new Map([
    [addDays(today, -1), { completedCount: 4, targetCount: 4 }],
    [addDays(today, -2), { completedCount: 5, targetCount: 4 }],
    [addDays(today, -3), { completedCount: 2, targetCount: 4 }],
  ]);
  const res = computeGardenStreaks(map, today, 10);
  assert.equal(res.gardenStreak, 2);
  assert.equal(res.bestGardenStreak, 2);
});

test("buildWeekHistory and buildHeatmapDays return exact lengths", () => {
  const today = "2026-12-29";
  const week = buildWeekHistory(new Map(), [0, 1, 2, 3, 4, 5, 6], today, today, 1);
  assert.equal(week.length, 7);
  assert.equal(week.filter((d) => d.isToday).length, 1);

  const heatmap = buildHeatmapDays(new Map(), today, 84);
  assert.equal(heatmap.length, 84);
  assert.equal(heatmap[83].date, today);
});

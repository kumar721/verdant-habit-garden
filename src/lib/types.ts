import type {
  FrequencyType,
  GrowthStageKey,
  HabitCategory,
  PlantRarity,
  UnlockType,
} from "./plants-catalog";

export interface PlantSpecies {
  id: number;
  slug: string;
  name: string;
  scientificName: string;
  rarity: PlantRarity;
  description: string;
  accentColor: string;
  secondaryColor: string;
  unlockType: UnlockType;
  unlockThreshold: number;
  sortOrder: number;
  unlocked: boolean;
  unlockedAt: string | null;
  progressCurrent: number;
  progressTarget: number;
  progressPct: number;
}

export interface WeekDayStatus {
  date: string;
  label: string;
  scheduled: boolean;
  completed: boolean;
  count: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface GrowthInfo {
  stage: GrowthStageKey;
  stageIndex: number; // 0..4
  label: string;
  completions: number;
  nextThreshold: number | null;
  progressPct: number;
  isThirsty: boolean;
  daysSinceLastWater: number | null;
}

export interface HabitWithStats {
  id: string;
  title: string;
  description: string;
  category: HabitCategory;
  speciesId: number;
  species: {
    id: number;
    slug: string;
    name: string;
    scientificName: string;
    rarity: PlantRarity;
    accentColor: string;
    secondaryColor: string;
  };
  plotIndex: number | null;
  frequencyType: FrequencyType;
  frequencyDays: number[];
  targetPerDay: number;
  color: string;
  isArchived: boolean;
  createdAt: string;
  todayCount: number;
  todayCompleted: boolean;
  isScheduledForSelectedDate: boolean;
  currentStreak: number;
  bestStreak: number;
  totalCompletions: number;
  lastCompletedDate: string | null;
  growth: GrowthInfo;
  weekHistory: WeekDayStatus[];
}

export interface GardenerProfile {
  id: string;
  displayName: string;
  dailyGoalMode: "scheduled" | "custom";
  dailyGoalCount: number;
  xp: number;
  level: number;
  levelXpCurrent: number;
  levelXpNext: number;
  levelProgressPct: number;
  weekStartsOn: 0 | 1;
  timezone: string;
}

export interface DailyGoalSummary {
  date: string;
  completedCount: number;
  targetCount: number;
  scheduledCount: number;
  progressPct: number;
  isMet: boolean;
  gardenStreak: number;
  bestGardenStreak: number;
  mood: "dawn" | "morning" | "sunlit" | "golden";
}

export interface ActivityEvent {
  id: string;
  eventType: "plant_unlocked" | "stage_up" | "goal_met" | "level_up" | "habit_created";
  title: string;
  detail: string;
  speciesSlug: string | null;
  speciesName: string | null;
  habitTitle: string | null;
  createdAt: string;
}

export interface DashboardPayload {
  dbConnected: true;
  selectedDate: string;
  todayDate: string;
  profile: GardenerProfile;
  dailyGoal: DailyGoalSummary;
  habits: HabitWithStats[];
  plants: PlantSpecies[];
  stats: {
    totalCompletions: number;
    activeHabits: number;
    unlockedPlantsCount: number;
    totalPlantsCount: number;
    longestStreak: number;
    bloomingCount: number;
  };
  recentEvents: ActivityEvent[];
}

export interface ToggleHabitResponse {
  habitId: string;
  logDate: string;
  count: number;
  completed: boolean;
  xpDelta: number;
  newlyUnlockedPlants: Array<{
    id: number;
    slug: string;
    name: string;
    rarity: PlantRarity;
    accentColor: string;
    secondaryColor: string;
  }>;
  stageChanged: boolean;
  newStage: GrowthStageKey;
  newStageLabel: string;
  leveledUp: boolean;
  newLevel: number;
  dailyGoalJustMet: boolean;
}

export interface HeatmapDay {
  date: string;
  completedCount: number;
  totalScheduled: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface ProgressPayload {
  dbConnected: true;
  todayDate: string;
  profile: GardenerProfile;
  summary: {
    totalCompletions: number;
    completionRate30d: number;
    gardenStreak: number;
    bestGardenStreak: number;
    longestHabitStreak: number;
    activeDays30d: number;
    xp: number;
    level: number;
  };
  heatmap: HeatmapDay[];
  categoryBreakdown: Array<{
    category: HabitCategory;
    label: string;
    color: string;
    completions: number;
    habitCount: number;
    pct: number;
  }>;
  habitLeaderboard: Array<{
    id: string;
    title: string;
    category: HabitCategory;
    speciesSlug: string;
    speciesName: string;
    accentColor: string;
    secondaryColor: string;
    currentStreak: number;
    bestStreak: number;
    totalCompletions: number;
    stage: GrowthStageKey;
    stageLabel: string;
  }>;
  recentEvents: ActivityEvent[];
}

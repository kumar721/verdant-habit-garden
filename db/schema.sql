-- Verdant: Habit Tracker That Grows a Garden
-- PostgreSQL Schema (compatible with PostgreSQL 13+)

CREATE TABLE IF NOT EXISTS gardener_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL DEFAULT 'Gardener',
  daily_goal_mode TEXT NOT NULL DEFAULT 'scheduled' CHECK (daily_goal_mode IN ('scheduled', 'custom')),
  daily_goal_count SMALLINT NOT NULL DEFAULT 4 CHECK (daily_goal_count >= 1 AND daily_goal_count <= 20),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level SMALLINT NOT NULL DEFAULT 1 CHECK (level >= 1),
  week_starts_on SMALLINT NOT NULL DEFAULT 1 CHECK (week_starts_on IN (0, 1)),
  timezone TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plant_species (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  scientific_name TEXT NOT NULL,
  rarity TEXT NOT NULL CHECK (rarity IN ('starter', 'common', 'rare', 'mythic')),
  description TEXT NOT NULL,
  accent_color TEXT NOT NULL,
  secondary_color TEXT NOT NULL,
  unlock_type TEXT NOT NULL CHECK (unlock_type IN ('starter', 'streak', 'total_completions')),
  unlock_threshold INTEGER NOT NULL DEFAULT 0 CHECK (unlock_threshold >= 0),
  sort_order SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS unlocked_plants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES gardener_profiles(id) ON DELETE CASCADE,
  species_id INTEGER NOT NULL REFERENCES plant_species(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, species_id)
);

CREATE TABLE IF NOT EXISTS habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES gardener_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('mind', 'body', 'focus', 'creative', 'care', 'social')),
  species_id INTEGER NOT NULL REFERENCES plant_species(id),
  plot_index SMALLINT CHECK (plot_index IS NULL OR (plot_index >= 0 AND plot_index < 12)),
  frequency_type TEXT NOT NULL DEFAULT 'daily' CHECK (frequency_type IN ('daily', 'weekdays', 'custom')),
  frequency_days SMALLINT[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6]::SMALLINT[],
  target_per_day SMALLINT NOT NULL DEFAULT 1 CHECK (target_per_day >= 1 AND target_per_day <= 20),
  color TEXT NOT NULL DEFAULT '#2F6F4E',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_habits_unique_active_plot
  ON habits (profile_id, plot_index)
  WHERE is_archived = FALSE AND plot_index IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_habits_profile_active
  ON habits (profile_id, is_archived, created_at);

CREATE TABLE IF NOT EXISTS habit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES gardener_profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  count SMALLINT NOT NULL DEFAULT 0 CHECK (count >= 0),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  xp_awarded SMALLINT NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  note TEXT NOT NULL DEFAULT '',
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (habit_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_habit_logs_profile_date
  ON habit_logs (profile_id, log_date DESC);

CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date
  ON habit_logs (habit_id, log_date DESC);

CREATE TABLE IF NOT EXISTS activity_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES gardener_profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('plant_unlocked', 'stage_up', 'goal_met', 'level_up', 'habit_created')),
  title TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  species_id INTEGER REFERENCES plant_species(id) ON DELETE SET NULL,
  habit_id UUID REFERENCES habits(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_events_profile_created
  ON activity_events (profile_id, created_at DESC);

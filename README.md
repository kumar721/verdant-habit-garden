# Verdant — Habit Tracker That Grows a Garden

Every habit you complete waters your virtual garden. Build streaks, unlock rare botanical species, and stay motivated with gentle daily goals — backed by **Next.js** and **PostgreSQL**.

## Features

- **Interactive 12-plot raised-bed garden**: Dynamic lighting moods (*Morning Mist → Dewy Morning → Sunlit Courtyard → Golden Hour*), custom hand-crafted SVG botanical art, hover quick-watering, and arrange/replant mode with plot swapping.
- **5 visible growth stages per plant**: *Seed → Sprout → Seedling → Blooming → Flourishing*, driven by your PostgreSQL completion history, plus a gentle non-punitive *Needs water* indicator after 2+ missed days.
- **10 unlockable botanical species** in **The Conservatory**: Starter (*Sunburst Marigold*, *Sweet Mint*, *Emerald Fern*), Common (*Lavender Spire*, *Terracotta Tulip*, *Bluebell Iris*), Rare (*Rosemary Bonsai*, *Cherry Blossom*), and Mythic (*Golden Lotus*, *Starlight Orchid*).
- **Streaks & Daily Goals**: Schedule-aware habit streaks (skipping rest days), multi-target habits (e.g., 4 glasses of water/day), overall garden streak, gardener XP & levels, 12-week watering heatmap, category balance, and Garden Journal.

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Create a PostgreSQL database**:
   ```bash
   createdb -U postgres verdant_garden
   ```

3. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and update `DATABASE_URL` with your PostgreSQL password:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/verdant_garden"
   ```

4. **Initialize schema & seed starter plants**:
   ```bash
   npm run db:setup
   ```
   *(To seed only the plant catalog without starter habits, run `npm run db:init && node scripts/db-seed.mjs --catalog-only`.)*

5. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — Start Next.js dev server
- `npm run build` — Production build
- `npm run start` — Serve production build
- `npm run typecheck` — TypeScript check
- `npm test` — Run unit tests for streak, growth-stage, XP, and mood logic
- `npm run db:init` — Apply `db/schema.sql` to PostgreSQL
- `npm run db:seed` — Seed plant species catalog & starter garden data
- `npm run db:setup` — Run `db:init` and `db:seed`

## Database Schema

Defined in `db/schema.sql`:

- `gardener_profiles` — Gardener name, daily goal mode/count, XP, level, week start, timezone
- `plant_species` — 10 botanical species with rarity & unlock criteria
- `unlocked_plants` — Species unlocked by the gardener
- `habits` — Active/archived habits, category, species, schedule days, target count, and garden `plot_index` (unique per active habit)
- `habit_logs` — Daily completion counts, XP awarded, notes (unique per `(habit_id, log_date)`)
- `activity_events` — Unlock, stage-up, daily goal, and level-up journal entries

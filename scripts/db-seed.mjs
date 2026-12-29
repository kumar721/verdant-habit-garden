import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const { Pool } = pg;

const DEFAULT_PROFILE_ID = "00000000-0000-0000-0000-000000000001";

const SPECIES = [
  {
    slug: "sunburst-marigold",
    name: "Sunburst Marigold",
    scientific_name: "Tagetes erecta",
    rarity: "starter",
    description: "Warm golden petals that brighten even the quietest morning routines.",
    accent_color: "#E09A25",
    secondary_color: "#F6C95E",
    unlock_type: "starter",
    unlock_threshold: 0,
    sort_order: 1,
  },
  {
    slug: "sweet-mint",
    name: "Sweet Mint",
    scientific_name: "Mentha spicata",
    rarity: "starter",
    description: "Crisp, resilient leaves that thrive on small, steady daily care.",
    accent_color: "#3E9266",
    secondary_color: "#89C9A3",
    unlock_type: "starter",
    unlock_threshold: 0,
    sort_order: 2,
  },
  {
    slug: "emerald-fern",
    name: "Emerald Fern",
    scientific_name: "Nephrolepis exaltata",
    rarity: "starter",
    description: "Unfurling fronds that reward calm focus and unhurried repetition.",
    accent_color: "#2F6F4E",
    secondary_color: "#65AB7E",
    unlock_type: "starter",
    unlock_threshold: 0,
    sort_order: 3,
  },
  {
    slug: "lavender-spire",
    name: "Lavender Spire",
    scientific_name: "Lavandula angustifolia",
    rarity: "common",
    description: "Fragrant violet spikes grown by holding a gentle rhythm for three straight days.",
    accent_color: "#7E67B8",
    secondary_color: "#B7A6DF",
    unlock_type: "streak",
    unlock_threshold: 3,
    sort_order: 4,
  },
  {
    slug: "terracotta-tulip",
    name: "Terracotta Tulip",
    scientific_name: "Tulipa gesneriana",
    rarity: "common",
    description: "A cupped clay-red bloom celebrating your first handful of kept promises.",
    accent_color: "#C96D4B",
    secondary_color: "#E7A081",
    unlock_type: "total_completions",
    unlock_threshold: 5,
    sort_order: 5,
  },
  {
    slug: "bluebell-iris",
    name: "Bluebell Iris",
    scientific_name: "Iris reticulata",
    rarity: "common",
    description: "Sky-washed petals that open wide once your roots reach ten check-ins deep.",
    accent_color: "#4E82AE",
    secondary_color: "#95BFE0",
    unlock_type: "total_completions",
    unlock_threshold: 10,
    sort_order: 6,
  },
  {
    slug: "rosemary-bonsai",
    name: "Rosemary Bonsai",
    scientific_name: "Salvia rosmarinus",
    rarity: "rare",
    description: "Sculpted evergreen boughs shaped by a full week of uninterrupted devotion.",
    accent_color: "#4C7C6B",
    secondary_color: "#8DB3A4",
    unlock_type: "streak",
    unlock_threshold: 7,
    sort_order: 7,
  },
  {
    slug: "cherry-blossom",
    name: "Cherry Blossom",
    scientific_name: "Prunus serrulata",
    rarity: "rare",
    description: "Soft spring canopy that showers the courtyard with blush petals in full bloom.",
    accent_color: "#D6778D",
    secondary_color: "#F2BCC8",
    unlock_type: "total_completions",
    unlock_threshold: 25,
    sort_order: 8,
  },
  {
    slug: "golden-lotus",
    name: "Golden Lotus",
    scientific_name: "Nelumbo nucifera",
    rarity: "mythic",
    description: "A luminous bloom born from a fourteen-day streak of serene consistency.",
    accent_color: "#D2921F",
    secondary_color: "#FCE09B",
    unlock_type: "streak",
    unlock_threshold: 14,
    sort_order: 9,
  },
  {
    slug: "starlight-orchid",
    name: "Starlight Orchid",
    scientific_name: "Phalaenopsis celestis",
    rarity: "mythic",
    description: "The conservatory's rarest jewel—awakened only after fifty mindful completions.",
    accent_color: "#6B5CE7",
    secondary_color: "#C8C1FF",
    unlock_type: "total_completions",
    unlock_threshold: 50,
    sort_order: 10,
  },
];

function dateStrDaysAgo(daysAgo) {
  const dt = new Date();
  dt.setUTCHours(12, 0, 0, 0);
  dt.setUTCDate(dt.getUTCDate() - daysAgo);
  return dt.toISOString().slice(0, 10);
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("ERROR: DATABASE_URL is missing. Copy .env.example to .env.local and configure PostgreSQL.");
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. Ensure default gardener profile
    await client.query(
      `INSERT INTO gardener_profiles (id, display_name, daily_goal_mode, daily_goal_count, xp, level, week_starts_on, timezone)
       VALUES ($1, 'Gardener', 'scheduled', 4, 0, 1, 1, 'UTC')
       ON CONFLICT (id) DO NOTHING`,
      [DEFAULT_PROFILE_ID]
    );

    // 2. Upsert plant species catalog
    const speciesBySlug = new Map();
    for (const sp of SPECIES) {
      const res = await client.query(
        `INSERT INTO plant_species (slug, name, scientific_name, rarity, description, accent_color, secondary_color, unlock_type, unlock_threshold, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           scientific_name = EXCLUDED.scientific_name,
           rarity = EXCLUDED.rarity,
           description = EXCLUDED.description,
           accent_color = EXCLUDED.accent_color,
           secondary_color = EXCLUDED.secondary_color,
           unlock_type = EXCLUDED.unlock_type,
           unlock_threshold = EXCLUDED.unlock_threshold,
           sort_order = EXCLUDED.sort_order
         RETURNING id, slug`,
        [
          sp.slug,
          sp.name,
          sp.scientific_name,
          sp.rarity,
          sp.description,
          sp.accent_color,
          sp.secondary_color,
          sp.unlock_type,
          sp.unlock_threshold,
          sp.sort_order,
        ]
      );
      speciesBySlug.set(res.rows[0].slug, res.rows[0].id);
    }

    // 3. Unlock starter plants
    for (const sp of SPECIES.filter((s) => s.unlock_type === "starter")) {
      await client.query(
        `INSERT INTO unlocked_plants (profile_id, species_id)
         VALUES ($1, $2)
         ON CONFLICT (profile_id, species_id) DO NOTHING`,
        [DEFAULT_PROFILE_ID, speciesBySlug.get(sp.slug)]
      );
    }

    // 4. Only seed starter habits if the garden is completely empty
    const existingHabits = await client.query(
      `SELECT COUNT(*)::int AS count FROM habits WHERE profile_id = $1`,
      [DEFAULT_PROFILE_ID]
    );

    if (existingHabits.rows[0].count === 0 && !process.argv.includes("--catalog-only")) {
      const sampleHabits = [
        {
          title: "Morning sunlight walk",
          description: "Step outside for 15 quiet minutes before checking messages.",
          category: "body",
          speciesSlug: "sunburst-marigold",
          plotIndex: 1,
          targetPerDay: 1,
          color: "#2F6F4E",
          daysAgoCompleted: [1, 2, 3, 4, 5, 6, 8, 9, 10],
        },
        {
          title: "Hydrate deeply",
          description: "Drink 4 tall glasses of water spread across the day.",
          category: "care",
          speciesSlug: "sweet-mint",
          plotIndex: 2,
          targetPerDay: 4,
          color: "#A87B1A",
          daysAgoCompleted: [1, 2, 3, 4, 5, 7, 8],
        },
        {
          title: "Read 20 pages",
          description: "Trade evening scrolling for a chapter of a good book.",
          category: "mind",
          speciesSlug: "lavender-spire",
          plotIndex: 5,
          targetPerDay: 1,
          color: "#6A56A0",
          daysAgoCompleted: [1, 2, 3, 4, 6],
        },
        {
          title: "Deep focus block",
          description: "One distraction-free 45-minute session on meaningful work.",
          category: "focus",
          speciesSlug: "emerald-fern",
          plotIndex: 6,
          targetPerDay: 1,
          color: "#3C6E94",
          daysAgoCompleted: [1, 2, 3, 5, 6, 7],
        },
        {
          title: "Sketch or journal",
          description: "Capture three quick observations from today.",
          category: "creative",
          speciesSlug: "terracotta-tulip",
          plotIndex: 9,
          targetPerDay: 1,
          color: "#B85D3B",
          daysAgoCompleted: [3, 4],
        },
      ];

      // Unlock the sample species referenced above so everything stays consistent
      for (const slug of ["lavender-spire", "terracotta-tulip", "bluebell-iris"]) {
        const spId = speciesBySlug.get(slug);
        if (spId) {
          await client.query(
            `INSERT INTO unlocked_plants (profile_id, species_id)
             VALUES ($1, $2)
             ON CONFLICT (profile_id, species_id) DO NOTHING`,
            [DEFAULT_PROFILE_ID, spId]
          );
        }
      }

      let totalXp = 0;
      for (const h of sampleHabits) {
        const inserted = await client.query(
          `INSERT INTO habits (profile_id, title, description, category, species_id, plot_index, frequency_type, frequency_days, target_per_day, color)
           VALUES ($1, $2, $3, $4, $5, $6, 'daily', ARRAY[0,1,2,3,4,5,6]::SMALLINT[], $7, $8)
           RETURNING id`,
          [
            DEFAULT_PROFILE_ID,
            h.title,
            h.description,
            h.category,
            speciesBySlug.get(h.speciesSlug),
            h.plotIndex,
            h.targetPerDay,
            h.color,
          ]
        );
        const habitId = inserted.rows[0].id;

        for (const d of h.daysAgoCompleted) {
          const logDate = dateStrDaysAgo(d);
          const xp = 15;
          totalXp += xp;
          await client.query(
            `INSERT INTO habit_logs (habit_id, profile_id, log_date, count, completed, xp_awarded, completed_at)
             VALUES ($1, $2, $3::date, $4, TRUE, $5, NOW())
             ON CONFLICT (habit_id, log_date) DO NOTHING`,
            [habitId, DEFAULT_PROFILE_ID, logDate, h.targetPerDay, xp]
          );
        }
      }

      // Compute level from XP
      let remaining = totalXp;
      let level = 1;
      let needed = 100;
      while (remaining >= needed) {
        remaining -= needed;
        level += 1;
        needed = 100 + (level - 1) * 40;
      }

      await client.query(
        `UPDATE gardener_profiles SET xp = $2, level = $3, updated_at = NOW() WHERE id = $1`,
        [DEFAULT_PROFILE_ID, totalXp, level]
      );

      await client.query(
        `INSERT INTO activity_events (profile_id, event_type, title, detail, species_id)
         VALUES
           ($1, 'plant_unlocked', 'Lavender Spire unlocked', 'Earned by holding a 3-day streak.', $2),
           ($1, 'plant_unlocked', 'Terracotta Tulip unlocked', 'Awarded after your first 5 habit check-ins.', $3),
           ($1, 'plant_unlocked', 'Bluebell Iris unlocked', 'Bloomed after reaching 10 total completions.', $4)`,
        [
          DEFAULT_PROFILE_ID,
          speciesBySlug.get("lavender-spire"),
          speciesBySlug.get("terracotta-tulip"),
          speciesBySlug.get("bluebell-iris"),
        ]
      );

      console.log(`Seeded 5 starter habits and ${totalXp} XP into PostgreSQL.`);
    } else {
      console.log("Plant catalog synced (existing habits preserved).");
    }

    await client.query("COMMIT");
    console.log("Seed complete.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err.message || err);
  process.exit(1);
});

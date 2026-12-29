export type PlantRarity = "starter" | "common" | "rare" | "mythic";
export type UnlockType = "starter" | "streak" | "total_completions";
export type HabitCategory = "mind" | "body" | "focus" | "creative" | "care" | "social";
export type FrequencyType = "daily" | "weekdays" | "custom";
export type GrowthStageKey = "seed" | "sprout" | "seedling" | "blooming" | "flourishing";

export interface PlantSpeciesSeed {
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
}

export const PLANT_SPECIES_CATALOG: PlantSpeciesSeed[] = [
  {
    slug: "sunburst-marigold",
    name: "Sunburst Marigold",
    scientificName: "Tagetes erecta",
    rarity: "starter",
    description: "Warm golden petals that brighten even the quietest morning routines.",
    accentColor: "#E09A25",
    secondaryColor: "#F6C95E",
    unlockType: "starter",
    unlockThreshold: 0,
    sortOrder: 1,
  },
  {
    slug: "sweet-mint",
    name: "Sweet Mint",
    scientificName: "Mentha spicata",
    rarity: "starter",
    description: "Crisp, resilient leaves that thrive on small, steady daily care.",
    accentColor: "#3E9266",
    secondaryColor: "#89C9A3",
    unlockType: "starter",
    unlockThreshold: 0,
    sortOrder: 2,
  },
  {
    slug: "emerald-fern",
    name: "Emerald Fern",
    scientificName: "Nephrolepis exaltata",
    rarity: "starter",
    description: "Unfurling fronds that reward calm focus and unhurried repetition.",
    accentColor: "#2F6F4E",
    secondaryColor: "#65AB7E",
    unlockType: "starter",
    unlockThreshold: 0,
    sortOrder: 3,
  },
  {
    slug: "lavender-spire",
    name: "Lavender Spire",
    scientificName: "Lavandula angustifolia",
    rarity: "common",
    description: "Fragrant violet spikes grown by holding a gentle rhythm for three straight days.",
    accentColor: "#7E67B8",
    secondaryColor: "#B7A6DF",
    unlockType: "streak",
    unlockThreshold: 3,
    sortOrder: 4,
  },
  {
    slug: "terracotta-tulip",
    name: "Terracotta Tulip",
    scientificName: "Tulipa gesneriana",
    rarity: "common",
    description: "A cupped clay-red bloom celebrating your first handful of kept promises.",
    accentColor: "#C96D4B",
    secondaryColor: "#E7A081",
    unlockType: "total_completions",
    unlockThreshold: 5,
    sortOrder: 5,
  },
  {
    slug: "bluebell-iris",
    name: "Bluebell Iris",
    scientificName: "Iris reticulata",
    rarity: "common",
    description: "Sky-washed petals that open wide once your roots reach ten check-ins deep.",
    accentColor: "#4E82AE",
    secondaryColor: "#95BFE0",
    unlockType: "total_completions",
    unlockThreshold: 10,
    sortOrder: 6,
  },
  {
    slug: "rosemary-bonsai",
    name: "Rosemary Bonsai",
    scientificName: "Salvia rosmarinus",
    rarity: "rare",
    description: "Sculpted evergreen boughs shaped by a full week of uninterrupted devotion.",
    accentColor: "#4C7C6B",
    secondaryColor: "#8DB3A4",
    unlockType: "streak",
    unlockThreshold: 7,
    sortOrder: 7,
  },
  {
    slug: "cherry-blossom",
    name: "Cherry Blossom",
    scientificName: "Prunus serrulata",
    rarity: "rare",
    description: "Soft spring canopy that showers the courtyard with blush petals in full bloom.",
    accentColor: "#D6778D",
    secondaryColor: "#F2BCC8",
    unlockType: "total_completions",
    unlockThreshold: 25,
    sortOrder: 8,
  },
  {
    slug: "golden-lotus",
    name: "Golden Lotus",
    scientificName: "Nelumbo nucifera",
    rarity: "mythic",
    description: "A luminous bloom born from a fourteen-day streak of serene consistency.",
    accentColor: "#D2921F",
    secondaryColor: "#FCE09B",
    unlockType: "streak",
    unlockThreshold: 14,
    sortOrder: 9,
  },
  {
    slug: "starlight-orchid",
    name: "Starlight Orchid",
    scientificName: "Phalaenopsis celestis",
    rarity: "mythic",
    description: "The conservatory's rarest jewel—awakened only after fifty mindful completions.",
    accentColor: "#6B5CE7",
    secondaryColor: "#C8C1FF",
    unlockType: "total_completions",
    unlockThreshold: 50,
    sortOrder: 10,
  },
];

export const CATEGORY_META: Record<
  HabitCategory,
  { label: string; color: string; bg: string; border: string }
> = {
  mind: { label: "Mind", color: "#6A56A0", bg: "#F4F1FA", border: "#DED6EE" },
  body: { label: "Body", color: "#2F6F4E", bg: "#EEF5F0", border: "#CBE0D2" },
  focus: { label: "Focus", color: "#3C6E94", bg: "#EFF4F8", border: "#C9DCEB" },
  creative: { label: "Creative", color: "#B85D3B", bg: "#FAF1ED", border: "#EBD1C6" },
  care: { label: "Care", color: "#A87B1A", bg: "#FBF6E9", border: "#EADBB3" },
  social: { label: "Social", color: "#AE536D", bg: "#F9EFF2", border: "#E8CBD4" },
};

export const RARITY_META: Record<
  PlantRarity,
  { label: string; color: string; bg: string; border: string }
> = {
  starter: { label: "Starter", color: "#4E6A58", bg: "#EEF3EF", border: "#D2DED5" },
  common: { label: "Common", color: "#3B6B8F", bg: "#EDF4F8", border: "#C8DCE9" },
  rare: { label: "Rare", color: "#B05D3C", bg: "#FAF0EB", border: "#E8CEC1" },
  mythic: { label: "Mythic", color: "#9C6E0E", bg: "#FBF4E2", border: "#E8D298" },
};

export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"] as const;
export const GARDEN_PLOT_COUNT = 12;
export const DEFAULT_PROFILE_ID = "00000000-0000-0000-0000-000000000001";

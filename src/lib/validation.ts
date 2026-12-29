import { z } from "zod";

export const habitCategorySchema = z.enum([
  "mind",
  "body",
  "focus",
  "creative",
  "care",
  "social",
]);

export const frequencyTypeSchema = z.enum(["daily", "weekdays", "custom"]);

export const createHabitSchema = z.object({
  title: z.string().trim().min(1, "Give your habit a name.").max(80),
  description: z.string().trim().max(240).optional().default(""),
  category: habitCategorySchema.default("body"),
  speciesId: z.number().int().positive(),
  plotIndex: z.number().int().min(0).max(11).nullable().optional(),
  frequencyType: frequencyTypeSchema.default("daily"),
  frequencyDays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
  targetPerDay: z.number().int().min(1).max(20).optional().default(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const updateHabitSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(240).optional(),
  category: habitCategorySchema.optional(),
  speciesId: z.number().int().positive().optional(),
  plotIndex: z.number().int().min(0).max(11).nullable().optional(),
  frequencyType: frequencyTypeSchema.optional(),
  frequencyDays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
  targetPerDay: z.number().int().min(1).max(20).optional(),
  isArchived: z.boolean().optional(),
});

export const toggleHabitSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  action: z.enum(["toggle", "increment", "decrement", "set"]).optional().default("toggle"),
  count: z.number().int().min(0).max(20).optional(),
  note: z.string().trim().max(280).optional(),
});

export const updateSettingsSchema = z.object({
  displayName: z.string().trim().min(1).max(40).optional(),
  dailyGoalMode: z.enum(["scheduled", "custom"]).optional(),
  dailyGoalCount: z.number().int().min(1).max(20).optional(),
  weekStartsOn: z.union([z.literal(0), z.literal(1)]).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
});

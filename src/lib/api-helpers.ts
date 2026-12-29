import { NextResponse } from "next/server";
import { classifyDbError } from "./db";

export function handleApiError(err: unknown) {
  if (err instanceof Error) {
    if (err.message === "HABIT_NOT_FOUND") {
      return NextResponse.json({ error: "Habit not found." }, { status: 404 });
    }
    if (err.message === "SPECIES_NOT_FOUND") {
      return NextResponse.json({ error: "Plant species not found." }, { status: 404 });
    }
    if (err.message === "SPECIES_LOCKED") {
      return NextResponse.json(
        { error: "That plant species is still locked. Keep growing streaks to unlock it!" },
        { status: 403 }
      );
    }
    if (err.message === "PLOT_OCCUPIED") {
      return NextResponse.json(
        { error: "That garden plot already has a plant." },
        { status: 409 }
      );
    }
  }

  const classified = classifyDbError(err);
  const status =
    classified.code === "DB_NOT_CONFIGURED" ||
    classified.code === "DB_SCHEMA_MISSING" ||
    classified.code === "DB_UNREACHABLE" ||
    classified.code === "DB_AUTH_FAILED"
      ? 503
      : 500;

  return NextResponse.json(
    {
      dbConnected: false,
      code: classified.code,
      error: classified.message,
    },
    { status }
  );
}

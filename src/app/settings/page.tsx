"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Database, Save } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DbSetupNotice } from "@/components/DbSetupNotice";
import { apiGetSettings, apiUpdateSettings, IS_STATIC_DEMO } from "@/lib/client-api";
import type { GardenerProfile } from "@/lib/types";

const COMMON_TIMEZONES = [
  "UTC",
  "Asia/Kolkata",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export default function SettingsPage() {
  const [profile, setProfile] = useState<GardenerProfile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [dailyGoalMode, setDailyGoalMode] = useState<"scheduled" | "custom">("scheduled");
  const [dailyGoalCount, setDailyGoalCount] = useState(4);
  const [weekStartsOn, setWeekStartsOn] = useState<0 | 1>(1);
  const [timezone, setTimezone] = useState("UTC");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [dbError, setDbError] = useState<{ code?: string; message?: string } | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const res = await apiGetSettings();
      if (!res.ok) {
        setDbError({ code: res.code, message: res.error });
        return;
      }
      const p = res.data.profile;
      setProfile(p);
      setDisplayName(p.displayName);
      setDailyGoalMode(p.dailyGoalMode);
      setDailyGoalCount(p.dailyGoalCount);
      setWeekStartsOn(p.weekStartsOn);
      setTimezone(p.timezone);
      setDbError(null);
    } catch {
      setDbError({ code: "DB_UNREACHABLE", message: "Could not load settings." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await apiUpdateSettings({
        displayName: displayName.trim() || "Gardener",
        dailyGoalMode,
        dailyGoalCount,
        weekStartsOn,
        timezone,
      });
      if (res.ok) {
        setProfile(res.data.profile);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="max-w-2xl h-96 rounded-3xl bg-white animate-pulse" />
      </AppShell>
    );
  }

  if (dbError || !profile) {
    return (
      <AppShell>
        <DbSetupNotice code={dbError?.code} message={dbError?.message} onRetry={loadSettings} />
      </AppShell>
    );
  }

  return (
    <AppShell profile={profile}>
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e7466]">
          Preferences
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1f3026] mt-0.5 mb-6">
          Garden Settings
        </h1>

        <form onSubmit={handleSave} className="space-y-6">
          <section className="rounded-3xl bg-white border border-[#e4e0d2] p-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#3d5043] mb-1.5">
                Gardener name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
                className="w-full max-w-sm px-4 py-2.5 rounded-xl bg-[#fcfbf7] border border-[#dcd7c7] text-sm text-[#1f3026] focus:outline-none focus:border-[#2f6f4e]"
              />
            </div>

            <div className="pt-2 border-t border-[#f0ece1]">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#3d5043] mb-2">
                Daily goal calculation
              </label>
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDailyGoalMode("scheduled")}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    dailyGoalMode === "scheduled"
                      ? "bg-[#eef5f0] border-[#2f6f4e] ring-1 ring-[#2f6f4e]/30"
                      : "bg-[#fcfbf7] border-[#e4e0d2]"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1f3026]">All scheduled habits</p>
                  <p className="text-xs text-[#647569] mt-0.5">
                    Golden Hour unlocks when every habit scheduled today is watered.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setDailyGoalMode("custom")}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    dailyGoalMode === "custom"
                      ? "bg-[#eef5f0] border-[#2f6f4e] ring-1 ring-[#2f6f4e]/30"
                      : "bg-[#fcfbf7] border-[#e4e0d2]"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1f3026]">Custom daily target</p>
                  <p className="text-xs text-[#647569] mt-0.5">
                    Set a gentle minimum number of habits per day to keep your streak.
                  </p>
                </button>
              </div>

              {dailyGoalMode === "custom" && (
                <div className="mt-3 flex items-center gap-3">
                  <label className="text-xs font-medium text-[#4f6255]">Target habits/day:</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={dailyGoalCount}
                    onChange={(e) => setDailyGoalCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    className="w-20 px-3 py-1.5 rounded-xl bg-[#fcfbf7] border border-[#dcd7c7] text-sm font-semibold text-center tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#f0ece1]">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#3d5043] mb-1.5">
                  Week starts on
                </label>
                <select
                  value={weekStartsOn}
                  onChange={(e) => setWeekStartsOn(Number(e.target.value) as 0 | 1)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fcfbf7] border border-[#dcd7c7] text-sm text-[#1f3026]"
                >
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#3d5043] mb-1.5">
                  Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fcfbf7] border border-[#dcd7c7] text-sm text-[#1f3026]"
                >
                  {!COMMON_TIMEZONES.includes(timezone) && (
                    <option value={timezone}>{timezone}</option>
                  )}
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#2f6f4e] text-white text-sm font-semibold hover:bg-[#24593d] disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save preferences"}
              </button>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2f6f4e]">
                  <Check className="w-4 h-4" />
                  {IS_STATIC_DEMO ? "Saved in browser" : "Saved to PostgreSQL"}
                </span>
              )}
            </div>
          </section>

          <section className="rounded-3xl bg-[#f4f7f2] border border-[#d6e2d3] p-5 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-[#cfe0cd] text-[#2f6f4e] flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#1f3026]">
                {IS_STATIC_DEMO ? "Live GitHub Pages Preview" : "PostgreSQL connected"}
              </h2>
              <p className="text-xs text-[#546859] mt-0.5 leading-relaxed">
                {IS_STATIC_DEMO ? (
                  <>
                    This live preview persists your garden in browser{" "}
                    <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded">localStorage</code>.
                    Clone the repo and run <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded">npm run db:setup</code> for full PostgreSQL persistence.
                  </>
                ) : (
                  <>
                    Your habits, streaks, growth stages, XP, daily goals, and unlocked species are stored
                    persistently in PostgreSQL. Schema and seeds live in{" "}
                    <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded">db/schema.sql</code>{" "}
                    and{" "}
                    <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded">scripts/db-seed.mjs</code>.
                  </>
                )}
              </p>
            </div>
          </section>
        </form>
      </div>
    </AppShell>
  );
}

"use client";

import { Database, RefreshCw, Terminal } from "lucide-react";
import { PlantArtwork } from "./PlantArtwork";

interface DbSetupNoticeProps {
  message?: string;
  code?: string;
  onRetry?: () => void;
}

export function DbSetupNotice({ message, code, onRetry }: DbSetupNoticeProps) {
  return (
    <div className="max-w-2xl mx-auto my-8 bg-white rounded-3xl border border-[#e4e0d2] p-6 sm:p-8 shadow-[0_12px_40px_rgba(31,48,38,0.06)]">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 mb-6">
        <div className="w-20 h-20 rounded-2xl bg-[#eef5f0] border border-[#d6e4da] flex items-center justify-center shrink-0">
          <PlantArtwork
            slug="sunburst-marigold"
            stage="sprout"
            accentColor="#E09A25"
            secondaryColor="#F6C95E"
            className="w-16 h-16"
          />
        </div>
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#faf1ed] border border-[#ebd1c6] text-[#a95535] text-xs font-medium mb-2">
            <Database className="w-3.5 h-3.5" />
            {code === "DB_SCHEMA_MISSING"
              ? "Schema setup needed"
              : code === "DB_AUTH_FAILED"
              ? "PostgreSQL login failed"
              : "Connect PostgreSQL"}
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1f3026]">
            Your garden needs fertile soil
          </h1>
          <p className="text-sm text-[#5d6e62] mt-1.5">
            {message ||
              "Verdant stores all habits, streaks, garden plots, and unlocked plants in PostgreSQL."}
          </p>
        </div>
      </div>

      <div className="space-y-4 bg-[#f9f8f3] border border-[#e4e0d2] rounded-2xl p-5 text-sm">
        <div className="flex items-center gap-2 font-semibold text-[#1f3026]">
          <Terminal className="w-4 h-4 text-[#2f6f4e]" />
          Quick PostgreSQL setup
        </div>

        <ol className="space-y-3 text-[#415347] list-decimal list-inside">
          <li>
            Create a database named{" "}
            <code className="px-1.5 py-0.5 rounded bg-[#ece9de] font-mono text-xs text-[#1f3026]">
              verdant_garden
            </code>{" "}
            in PostgreSQL:
            <pre className="mt-1.5 p-2.5 rounded-xl bg-[#1f3026] text-[#eaf3ec] text-xs overflow-x-auto">
              createdb -U postgres verdant_garden
            </pre>
          </li>
          <li>
            Copy{" "}
            <code className="px-1.5 py-0.5 rounded bg-[#ece9de] font-mono text-xs text-[#1f3026]">
              .env.example
            </code>{" "}
            to{" "}
            <code className="px-1.5 py-0.5 rounded bg-[#ece9de] font-mono text-xs text-[#1f3026]">
              .env.local
            </code>{" "}
            and add your password:
            <pre className="mt-1.5 p-2.5 rounded-xl bg-[#1f3026] text-[#eaf3ec] text-xs overflow-x-auto">
              DATABASE_URL=&quot;postgresql://postgres:YOUR_PASSWORD@localhost:5432/verdant_garden&quot;
            </pre>
          </li>
          <li>
            Initialize the schema &amp; seed the 10 botanical species:
            <pre className="mt-1.5 p-2.5 rounded-xl bg-[#1f3026] text-[#eaf3ec] text-xs overflow-x-auto">
              npm run db:setup
            </pre>
          </li>
        </ol>
      </div>

      {onRetry && (
        <div className="mt-6 flex items-center justify-end">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2f6f4e] text-white text-sm font-medium hover:bg-[#25593e] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Check connection again
          </button>
        </div>
      )}
    </div>
  );
}

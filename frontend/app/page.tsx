"use client";

import { useEffect, useState } from "react";

interface HealthResponse {
  status: string;
  database: string;
  db_path?: string;
}

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as HealthResponse;
      })
      .then(setHealth)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-16 bg-white">
      <div className="max-w-lg w-full rounded-2xl border border-[#dddddd] p-8 shadow-sm text-center space-y-4">
        <div className="inline-flex items-center gap-2 text-[#ff385c] font-bold text-2xl tracking-tight">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
            <circle cx="12" cy="14" r="2.5" />
          </svg>
          <span>staylo</span>
        </div>
        <h1 className="text-xl font-semibold text-[#222222]">
          Marketplace Skeleton Ready
        </h1>
        <p className="text-sm text-[#717171]">
          Next.js App Router + Tailwind CSS connected to FastAPI via <code>/api/*</code> rewrite.
        </p>
        <div className="rounded-xl bg-[#f7f7f7] p-4 text-left text-xs font-mono">
          {health ? (
            <div className="text-emerald-700">
              Backend Health: <strong>{health.status}</strong> | DB:{" "}
              <strong>{health.database}</strong>
            </div>
          ) : error ? (
            <div className="text-rose-600">Backend unreachable: {error}</div>
          ) : (
            <div className="text-[#717171]">Checking /api/health...</div>
          )}
        </div>
      </div>
    </main>
  );
}

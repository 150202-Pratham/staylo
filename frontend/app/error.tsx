"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6 text-center space-y-5">
      <h1 className="text-2xl font-bold text-[#222222]">Something went wrong</h1>
      <p className="text-sm text-[#717171] max-w-md">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-xl bg-[#222222] px-5 py-2.5 text-sm font-semibold text-white hover:bg-black transition cursor-pointer"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-xl border border-[#dddddd] px-5 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7]"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const handleResetAll = () => {
    try {
      localStorage.removeItem("campuspulse_state_v1");
    } catch {
      // Ignore storage error
    }
    reset();
  };

  return (
    <div className="surface-card mx-auto my-12 max-w-lg rounded-2xl p-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--red-3)] text-[var(--red-11)]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-[var(--slate-12)]">Something went wrong</h2>
      <p className="mt-1.5 text-sm text-[var(--slate-11)]">
        {error.message || "An unexpected error occurred while rendering this view."}
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="radix-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Try Again</span>
        </button>
        <button
          type="button"
          onClick={handleResetAll}
          className="radix-btn-secondary rounded-xl px-4 py-2 text-sm font-semibold"
        >
          Reset Saved Profile
        </button>
      </div>
    </div>
  );
}

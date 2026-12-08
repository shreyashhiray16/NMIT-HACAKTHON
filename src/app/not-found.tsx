import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="surface-card mx-auto my-12 max-w-lg rounded-2xl p-8 text-center">
      <div className="font-mono-metric text-xs font-bold uppercase tracking-wider text-[var(--amber-11)]">
        404 — Page Not Found
      </div>
      <h1 className="mt-2 text-2xl font-bold text-[var(--slate-12)]">
        Route does not exist
      </h1>
      <p className="mt-2 text-sm text-[var(--slate-11)]">
        The requested CampusPulse AI workspace could not be found.
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <Link href="/" className="radix-btn-primary rounded-xl px-4 py-2 text-sm font-semibold">
          Go Home
        </Link>
        <Link href="/student" className="radix-btn-secondary rounded-xl px-4 py-2 text-sm font-semibold">
          Student Workspace
        </Link>
      </div>
    </div>
  );
}

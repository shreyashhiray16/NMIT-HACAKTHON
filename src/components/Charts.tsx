"use client";

import React, { useState } from "react";

export function ReadinessGauge({
  score,
  tier,
  size = 172,
}: {
  score: number;
  tier: string;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80
      ? "var(--jade-9)"
      : clamped >= 65
        ? "var(--indigo-9)"
        : clamped >= 45
          ? "var(--amber-9)"
          : "var(--red-9)";

  return (
    <div
      className="relative inline-flex flex-col items-center justify-center"
      role="img"
      aria-label={`Readiness score ${clamped} out of 100, tier ${tier}`}
    >
      <svg width={size} height={size} viewBox="0 0 160 160" className="-rotate-90">
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="var(--slate-4)"
          strokeWidth="14"
        />
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: "stroke-dashoffset 0.35s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono-metric text-4xl font-bold tracking-tight tabular-nums text-[var(--slate-12)]">
          {clamped}
        </span>
        <span className="text-xs font-medium text-[var(--slate-11)]">out of 100</span>
      </div>
    </div>
  );
}

export function HorizontalBarList({
  items,
}: {
  items: { label: string; value: number; max?: number; hint?: string; colorVar?: string }[];
}) {
  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const max = item.max ?? 100;
        const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((item.value / max) * 100))) : 0;
        return (
          <div
            key={item.label}
            className="rounded-lg px-2 py-1 transition-colors duration-150 hover:bg-[var(--slate-3)]"
          >
            <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
              <span className="font-medium text-[var(--slate-12)]">{item.label}</span>
              <span className="font-mono-metric font-semibold tabular-nums text-[var(--slate-12)]">
                {item.value}
                {max === 100 ? "%" : ` / ${max}`}
                {item.hint && (
                  <span className="ml-1.5 font-sans text-xs font-normal text-[var(--slate-11)]">
                    {item.hint}
                  </span>
                )}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--slate-4)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  backgroundColor: item.colorVar ?? "var(--indigo-9)",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TrajectoryLineChart({
  points,
}: {
  points: { label: string; score: number }[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) return null;
  const width = 560;
  const height = 190;
  const padX = 40;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1 ? padX + innerW / 2 : padX + (idx / (points.length - 1)) * innerW;
    const y = padY + innerH - (Math.max(0, Math.min(100, p.score)) / 100) * innerH;
    return { ...p, x, y };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-48 w-full overflow-visible"
        role="img"
        aria-label="Projected weekly readiness score trajectory"
      >
        {[25, 50, 75, 100].map((tick) => {
          const y = padY + innerH - (tick / 100) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="var(--slate-5)"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--slate-11)"
                className="text-[10px] tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="var(--indigo-9)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />

        {coords.map((c, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={c.label}
              tabIndex={0}
              role="button"
              aria-label={`${c.label}: projected score ${c.score} out of 100`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              className="cursor-pointer outline-none"
            >
              <circle
                cx={c.x}
                cy={c.y}
                r={isHovered ? 7 : 5}
                fill={idx === coords.length - 1 ? "var(--amber-9)" : "var(--indigo-9)"}
                stroke="var(--card-bg)"
                strokeWidth="2"
              />
              <text
                x={c.x}
                y={c.y - 11}
                textAnchor="middle"
                fill="var(--slate-12)"
                className="text-[10px] font-bold tabular-nums"
              >
                {c.score}
              </text>
              <text
                x={c.x}
                y={height - 2}
                textAnchor="middle"
                fill="var(--slate-11)"
                className="text-[10px]"
              >
                {c.label}
              </text>
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div className="mt-1 inline-flex items-center gap-2 rounded-lg border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-2.5 py-1 text-xs font-medium text-[var(--indigo-11)]">
          <span className="font-mono-metric font-bold">{activePoint.label}:</span>
          <span>Projected Readiness {activePoint.score}/100</span>
        </div>
      )}
    </div>
  );
}

"use client";

import { BookOpen, ExternalLink, PlayCircle } from "lucide-react";
import type { SkillResource } from "@/lib/types";

/** Renders accessible Docs/Practice and YouTube Tutorial pill links for a skill. */
export function ResourceBadges({ resources }: { resources: SkillResource[] }) {
  return (
    <>
      {resources.map((res) => {
        const isVideo = res.type === "video";
        return (
          <a
            key={res.url}
            href={res.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-85 ${
              isVideo
                ? "border-[var(--red-6)] bg-[var(--red-3)] text-[var(--red-11)]"
                : "border-[var(--indigo-6)] bg-[var(--indigo-3)] text-[var(--indigo-11)]"
            }`}
          >
            {isVideo ? (
              <PlayCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{res.title}</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        );
      })}
    </>
  );
}

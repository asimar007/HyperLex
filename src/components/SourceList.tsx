"use client";

import { useId, useState } from "react";
import { ArrowUpRight, ChevronDown, Library } from "lucide-react";
import type { Source } from "@/types";
import { classNames } from "@/lib/utils";
import Favicon from "./Favicon";

const COLLAPSED = 4;

export function SourceSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-2xl border border-rule bg-surface p-3 xl:grid-cols-1" aria-hidden="true">
      {Array.from({ length: COLLAPSED }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg bg-rail" />
      ))}
    </div>
  );
}

export default function SourceList({
  sources,
  activeCite,
  onHover,
}: {
  sources: Source[];
  activeCite: number | null;
  onHover: (n: number | null) => void;
}) {
  const heading = useId();
  const list = useId();
  const [expanded, setExpanded] = useState(false);
  if (sources.length === 0) return null;

  const showAll = expanded || (activeCite !== null && sources.findIndex((source) => source.id === activeCite) >= COLLAPSED);
  const visible = showAll ? sources : sources.slice(0, COLLAPSED);

  return (
    <section className="rounded-2xl border border-rule bg-surface" aria-labelledby={heading}>
      <div className="flex items-center justify-between gap-2 border-b border-rule px-3.5 py-3">
        <h3 id={heading} className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Library size={16} className="text-accent" aria-hidden="true" /> Sources
        </h3>
        <span className="rounded-md bg-rail px-1.5 py-0.5 text-xs font-semibold tabular-nums text-muted">{sources.length}</span>
      </div>
      <ol id={list} className="grid grid-cols-2 gap-1 p-2 xl:grid-cols-1">
        {visible.map((source) => {
          const active = activeCite === source.id;
          return (
            <li key={source.id} className="min-w-0">
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => onHover(source.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(source.id)}
                onBlur={() => onHover(null)}
                className={classNames(
                  "group flex h-full flex-col gap-1.5 rounded-lg border px-2.5 py-2 transition-colors",
                  active ? "border-marker bg-marker/20" : "border-transparent hover:border-accent/30 hover:bg-accent/5"
                )}
              >
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
                  <span className={classNames(
                    "inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded px-1 text-[10px] font-bold tabular-nums",
                    active ? "bg-marker text-marker-ink" : "bg-accent/10 text-accent"
                  )}>
                    {source.id}
                  </span>
                  <Favicon domain={source.domain} />
                  <span className="flex-1 truncate">{source.domain}</span>
                  <ArrowUpRight size={12} className="shrink-0 group-hover:text-accent" aria-hidden="true" />
                </span>
                <span className="line-clamp-2 text-[13px] font-medium leading-snug text-ink">{source.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
      {sources.length > COLLAPSED && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={showAll}
          aria-controls={list}
          className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-b-2xl border-t border-rule px-3 text-xs font-semibold text-accent transition-colors hover:bg-accent/5"
        >
          {expanded ? "Show fewer sources" : `Show all ${sources.length} sources`}
          <ChevronDown size={14} className={classNames("transition-transform", expanded && "rotate-180")} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

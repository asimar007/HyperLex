"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Compass, Copy, RotateCcw } from "lucide-react";
import type { Turn } from "@/types";
import { splitAnswer } from "@/lib/citations";
import { classNames } from "@/lib/utils";
import Answer from "./Answer";
import ImageStrip from "./ImageStrip";
import SourceList, { SourceSkeleton } from "./SourceList";

interface TurnViewProps {
  turn: Turn;
  streaming: boolean;
  isLast: boolean;
  busy: boolean;
  onRetry: (turnId: string) => void;
  onAsk: (query: string) => void;
}

function Working({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2.5 rounded-xl border border-rule bg-surface px-4 py-3 text-sm text-muted">
      <span className="pulse-dot shrink-0" aria-hidden="true" />
      <span className="break-words">{children}</span>
    </p>
  );
}

export default function TurnView({ turn, streaming, isLast, busy, onRetry, onAsk }: TurnViewProps) {
  const [activeCite, setActiveCite] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const { answer, followUps } = useMemo(() => splitAnswer(turn.answer), [turn.answer]);

  const rewrote = turn.searchQuery && turn.searchQuery.trim() !== turn.query.trim();
  const searching = turn.status === "searching";
  const hasSources = turn.sources.length > 0;
  const hasSourcePanel = searching || hasSources;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* Clipboard unavailable. */
    }
  };

  return (
    <article
      id={`turn-${turn.id}`}
      className={classNames("scroll-mt-[85px] border-b border-rule pb-10 pt-7 last:border-b-0 sm:pt-9", isLast && "min-h-[calc(100dvh-13rem)]")}
    >
      <h2 className="max-w-4xl break-words font-serif text-[clamp(1.8rem,4vw,3.1rem)] font-medium leading-[1.13] tracking-[-0.055em] text-ink">
        {turn.query}
      </h2>

      <div className={classNames("mt-6 grid gap-5 sm:mt-8 xl:gap-8", hasSourcePanel && "xl:grid-cols-[minmax(0,1fr)_16.5rem]")}>
        {hasSourcePanel && (
          <div className="min-w-0 xl:col-start-2 xl:row-start-1 xl:self-start">
            {hasSources ? (
              <SourceList sources={turn.sources} activeCite={activeCite} onHover={setActiveCite} />
            ) : (
              <SourceSkeleton />
            )}
          </div>
        )}

        <div className="min-w-0 max-w-[43rem] xl:col-start-1 xl:row-start-1">
          {searching && (
            <Working>Searching the web{rewrote ? <> for “{turn.searchQuery}”</> : null}</Working>
          )}

          {turn.status === "writing" && !answer && (
            <Working>
              Reading {turn.sources.length} {turn.sources.length === 1 ? "source" : "sources"}
            </Working>
          )}

          {answer && (
            <section aria-labelledby={`answer-${turn.id}`}>
              <h3 id={`answer-${turn.id}`} className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
                <Compass size={18} className="text-accent" aria-hidden="true" /> Answer
              </h3>
              <Answer
                markdown={answer}
                sources={turn.sources}
                streaming={streaming && turn.status === "writing"}
                activeCite={activeCite}
                onCiteHover={setActiveCite}
              />
            </section>
          )}

          {turn.status === "error" && (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3">
              <p className="text-sm font-semibold text-danger">This answer couldn’t be finished</p>
              <p className="mt-1 text-sm leading-relaxed text-ink">{turn.error}</p>
              <button type="button" onClick={() => onRetry(turn.id)} disabled={busy} className="btn-quiet mt-2 -ml-2">
                <RotateCcw size={14} aria-hidden="true" /> Try again
              </button>
            </div>
          )}

          {turn.status === "stopped" && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-rule bg-surface px-4 py-2 text-sm text-muted">
              <p role="status">Stopped before the answer was finished.</p>
              <button type="button" onClick={() => onRetry(turn.id)} disabled={busy} className="btn-quiet">
                <RotateCcw size={14} aria-hidden="true" /> Try again
              </button>
            </div>
          )}

          {turn.status === "done" && (
            <>
              <ImageStrip images={turn.images} />

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-rule pt-3">
                <button type="button" onClick={copy} className="btn-quiet">
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button type="button" onClick={() => onRetry(turn.id)} disabled={busy} className="btn-quiet">
                  <RotateCcw size={14} aria-hidden="true" /> Regenerate
                </button>
                {turn.model && (
                  <span className="text-xs text-muted sm:ml-auto">
                    Written by {turn.model}
                  </span>
                )}
              </div>

              {isLast && followUps.length > 0 && (
                <section className="mt-7" aria-labelledby={`followups-${turn.id}`}>
                  <h3 id={`followups-${turn.id}`} className="text-sm font-semibold text-ink">Follow-up questions</h3>
                  <ul className="mt-2 overflow-hidden rounded-xl border border-rule bg-surface">
                    {followUps.map((question) => (
                      <li key={question} className="border-b border-rule last:border-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onAsk(question)}
                          className="group flex min-h-11 w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-sm text-ink transition-colors hover:bg-accent/5 hover:text-accent disabled:opacity-50"
                        >
                          <span className="min-w-0 break-words">{question}</span>
                          <ArrowRight size={16} className="shrink-0 text-muted group-hover:text-accent" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

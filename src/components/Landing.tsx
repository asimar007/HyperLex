"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChartNoAxesCombined, CodeXml, Globe2, Layers3, Newspaper, Rocket, WalletCards } from "lucide-react";
import Composer from "./Composer";
import { useChat } from "@/context/ChatProvider";
import { getStories, researchPrompt, type Story } from "@/lib/hackerNews";
import { domainOf } from "@/lib/utils";

const suggestions = [
  { title: "India’s tech industry", description: "This month’s biggest stories", query: "What are the biggest developments in India's tech industry this month?", icon: Globe2, tone: "green" },
  { title: "Indian markets", description: "What’s moving stocks now", query: "How are Indian stock markets doing right now, and what is driving them?", icon: ChartNoAxesCombined, tone: "gold" },
  { title: "AI startup funding", description: "Who raised and what they build", query: "Which Indian AI startups raised funding recently, and what do they build?", icon: Rocket, tone: "violet" },
  { title: "How RAG works", description: "With a small Python example", query: "Explain retrieval-augmented generation with a small Python example", icon: CodeXml, tone: "blue" },
  { title: "Next.js vs. Astro", description: "For a content-heavy website", query: "Compare Next.js and Astro for a content-heavy website", icon: Layers3, tone: "rose" },
  { title: "The economics of UPI", description: "How instant payments make money", query: "How does UPI make money?", icon: WalletCards, tone: "green" },
];

interface LandingProps {
  input: string;
  setInput: (value: string) => void;
  onSubmit: () => void;
}

function HackerNewsPreview() {
  const { ask } = useChat();
  const [stories, setStories] = useState<Story[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getStories("top", 5)
      .then((result) => {
        if (!cancelled) setStories(result.slice(0, 4));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed || stories?.length === 0) {
    return (
      <p role="status" className="px-4 py-8 text-center text-sm text-muted">
        {failed ? "Couldn’t load the stories. Open the feed to try again." : "No stories are available right now."}
      </p>
    );
  }

  if (!stories) {
    return (
      <div role="status">
        <span className="sr-only">Loading Hacker News stories</span>
        <ul aria-hidden="true" className="divide-y divide-rule px-4">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="space-y-2 py-5">
              <div className="h-3.5 w-5/6 animate-pulse rounded bg-rule" />
              <div className="h-2.5 w-1/3 animate-pulse rounded bg-rule/70" />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-rule">
      {stories.map((story) => (
        <li key={story.id}>
          <button
            type="button"
            onClick={() => {
              const { query, searchHint } = researchPrompt(story);
              ask(query, { newConversation: true, searchHint });
            }}
            aria-label={`Research ${story.title}`}
            className="group flex min-h-[75px] w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-accent/5 focus-visible:-outline-offset-2"
          >
            <span className="min-w-0">
              <span className="line-clamp-2 text-sm font-semibold leading-snug text-ink group-hover:text-accent">{story.title}</span>
              <span className="mt-1 block truncate text-xs leading-4 text-muted">
                {story.url ? domainOf(story.url) : "news.ycombinator.com"} <span aria-hidden="true">·</span> {story.score} points
              </span>
            </span>
            <ArrowUpRight size={16} className="mt-0.5 shrink-0 text-muted group-hover:text-accent" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function Landing({ input, setInput, onSubmit }: LandingProps) {
  const { ask, busyTurnId, stop } = useChat();

  return (
    <div className="workspace-container pb-12">
      <section className="research-hero" aria-labelledby="research-heading">
        <div className="relative z-10 max-w-[540px]">
          <h1 id="research-heading" className="hero-title">
            What are you<br /> <em>curious about?</em>
          </h1>
          <p className="mt-4 max-w-[26rem] text-[15px] leading-relaxed text-[#d4e4de] sm:text-base">
            Get answers from the web with sources you can check.
          </p>
          <div className="mt-7 max-w-[485px]">
            <Composer
              value={input}
              onChange={setInput}
              onSubmit={onSubmit}
              onStop={stop}
              busy={busyTurnId !== null}
              large
              placeholder="Ask a question…"
            />
          </div>
        </div>
      </section>

      <div className="landing-grid mt-8 lg:mt-9">
        <section aria-labelledby="try-heading">
          <div className="mb-4">
            <h2 id="try-heading" className="panel-heading">Find a starting point</h2>
            <p className="mt-1 text-sm text-muted">Choose a question to start researching.</p>
          </div>
          <ul className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
            {suggestions.map(({ title, description, query, icon: Icon, tone }) => (
              <li key={query} className="min-w-0">
                <button
                  type="button"
                  onClick={() => ask(query, { newConversation: true })}
                  className="prompt-card group"
                >
                  <span className="prompt-icon" data-tone={tone} aria-hidden="true"><Icon size={18} strokeWidth={1.85} /></span>
                  <ArrowDownRight size={16} className="absolute right-3.5 top-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
                  <span className="mt-3 block text-sm font-semibold leading-snug text-ink">{title}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted">{description}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="hn-heading">
          <div className="mb-4">
            <h2 id="hn-heading" className="panel-heading">Hacker News</h2>
            <p className="mt-1 text-sm text-muted">Top stories you can research.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-rule bg-surface">
            <div className="flex min-h-12 items-center justify-between gap-2 border-b border-rule bg-rail/60 px-4">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                <Newspaper size={15} className="text-accent" aria-hidden="true" />
                Top stories
              </span>
              <Link href="/hackernews" className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-accent hover:underline">
                View feed <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <HackerNewsPreview />
          </div>
        </section>
      </div>
    </div>
  );
}

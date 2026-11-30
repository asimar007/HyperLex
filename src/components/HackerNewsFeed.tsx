"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ArrowUpRight, MessageSquare, RefreshCw, Rss, Search } from "lucide-react";
import { useChat } from "@/context/ChatProvider";
import { discussionUrl, feeds, getStories, researchPrompt, type Feed, type Story } from "@/lib/hackerNews";
import { classNames, domainOf, timeAgo } from "@/lib/utils";

function StorySkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading stories</span>
      <ol aria-hidden="true" className="divide-y divide-rule">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex items-start gap-4 px-4 py-5 sm:px-5">
            <div className="h-8 w-8 shrink-0 animate-pulse rounded-lg bg-rule" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-4 w-4/5 animate-pulse rounded bg-rule" />
              <div className="h-3 w-2/5 animate-pulse rounded bg-rule/70" />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function HackerNewsFeed() {
  const router = useRouter();
  const { ask } = useChat();
  const [feed, setFeed] = useState<Feed>("top");
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback((which: Feed, force = false) => {
    const id = ++requestId.current;
    return getStories(which, 30, force)
      .then((result) => {
        if (id === requestId.current) setStories(result);
      })
      .catch((err: unknown) => {
        if (id === requestId.current) {
          setError(err instanceof Error ? err.message : "Couldn’t load Hacker News.");
        }
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, []);

  useEffect(() => {
    void load("top");
  }, [load]);

  const changeFeed = (nextFeed: Feed) => {
    if (nextFeed === feed) return;
    setFeed(nextFeed);
    setStories([]);
    setError(null);
    setLoading(true);
    void load(nextFeed);
  };

  const refresh = () => {
    setError(null);
    setLoading(true);
    void load(feed, true);
  };

  const research = (story: Story) => {
    const { query, searchHint } = researchPrompt(story);
    ask(query, { newConversation: true, searchHint });
    router.push("/");
  };

  return (
    <div className="workspace-container pb-16">
      <div className="rounded-[24px] border border-rule bg-rail px-5 py-7 sm:px-8 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-grid h-10 w-10 place-items-center rounded-xl bg-orange-500/15 news-mark">
              <Rss size={20} aria-hidden="true" />
            </span>
            <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.06em] text-ink sm:text-5xl">Hacker News</h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
              Explore stories from Hacker News and research any of them with cited answers.
            </p>
          </div>
          <button type="button" onClick={refresh} disabled={loading} className="btn-secondary" aria-label="Refresh stories">
            <RefreshCw size={15} className={classNames(loading && "animate-spin")} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-rule bg-surface" aria-label="Hacker News stories">
        <div role="group" aria-label="Choose feed" className="flex flex-wrap gap-1 border-b border-rule p-2 sm:gap-2 sm:p-3">
          {feeds.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === feed}
              onClick={() => changeFeed(item.id)}
              className="feed-filter"
            >
              {item.label}
            </button>
          ))}
        </div>

        {error ? (
          <div role="alert" className="px-4 py-12 text-center">
            <p className="text-sm text-ink">{error}</p>
            <button type="button" onClick={refresh} className="btn-primary mt-4">
              Try again
            </button>
          </div>
        ) : loading && stories.length === 0 ? (
          <StorySkeleton />
        ) : stories.length === 0 ? (
          <p role="status" className="px-4 py-12 text-center text-sm text-muted">No stories in this feed right now.</p>
        ) : (
          <ol aria-busy={loading} className="divide-y divide-rule">
            {stories.map((story, i) => {
              const discussion = discussionUrl(story.id);
              const comments = story.descendants ?? 0;
              return (
                <li
                  key={story.id}
                  className="grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-x-3 px-4 py-4 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:gap-x-4 sm:px-5"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-rail text-xs font-semibold tabular-nums text-muted" aria-hidden="true">{i + 1}</span>
                  <div className="min-w-0">
                    <a
                      href={story.url ?? discussion}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline text-[16px] font-semibold leading-snug text-ink hover:text-accent"
                    >
                      {story.title} <ArrowUpRight size={13} className="inline text-muted group-hover:text-accent" aria-hidden="true" />
                    </a>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-muted">
                      {story.url && <span className="max-w-full truncate">{domainOf(story.url)}</span>}
                      <span className="inline-flex items-center gap-1">
                        <ArrowUp size={13} aria-hidden="true" /> {story.score} points
                      </span>
                      <a href={discussion} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-accent">
                        <MessageSquare size={13} aria-hidden="true" />
                        {comments} {comments === 1 ? "comment" : "comments"}
                      </a>
                      <span>by {story.by}</span>
                      <time dateTime={new Date(story.time * 1000).toISOString()}>{timeAgo(story.time * 1000)}</time>
                    </div>
                  </div>
                  <div className="col-start-2 mt-2 sm:col-start-3 sm:mt-0 sm:self-center">
                    <button type="button" onClick={() => research(story)} className="btn-secondary text-accent">
                      <Search size={14} aria-hidden="true" />
                      Research
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

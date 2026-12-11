"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Conversation, HistoryItem, Turn } from "@/types";
import { readEvents } from "@/lib/stream";
import { splitAnswer } from "@/lib/citations";
import {
  CONVERSATIONS_KEY,
  loadActiveId,
  loadConversations,
  readConversations,
  saveActiveId,
  saveConversations,
} from "@/lib/storage";
import { uid } from "@/lib/utils";

interface AskOptions {
  /** Start a fresh conversation instead of following up in the open one */
  newConversation?: boolean;
  /** Search for this instead of the question itself (used for Hacker News stories) */
  searchHint?: string;
}

interface ChatContextValue {
  hydrated: boolean;
  conversations: Conversation[];
  active: Conversation | null;
  activeId: string | null;
  busyTurnId: string | null;
  ask: (query: string, options?: AskOptions) => void;
  retry: (turnId: string) => void;
  stop: () => void;
  /** Open a conversation, or null to start a new one */
  setActiveId: (id: string | null) => void;
  deleteConversation: (id: string) => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

const HISTORY_TURNS = 3;

function historyFrom(turns: Turn[]): HistoryItem[] {
  return turns
    .filter((t) => t.status === "done" && t.answer.trim())
    .slice(-HISTORY_TURNS)
    .map((t) => ({ query: t.query, answer: splitAnswer(t.answer).answer }));
}

const noSubscribe = () => () => {};

function loadSaved(): { conversations: Conversation[]; activeId: string | null } {
  if (typeof window === "undefined") return { conversations: [], activeId: null };
  const conversations = loadConversations();
  const activeId = loadActiveId();
  return { conversations, activeId: conversations.some((c) => c.id === activeId) ? activeId : null };
}

function errorMessage(err: unknown): string {
  if (err instanceof TypeError) return "Couldn't reach the server. Check your connection and try again.";
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Try again.";
}

export function ChatProvider({ children }: { children: ReactNode }) {
  // false on the server and during hydration, true afterwards
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [saved] = useState(loadSaved);
  const [conversations, setConversations] = useState(saved.conversations);
  const [activeId, setActiveId] = useState(saved.activeId);
  const [busyTurnId, setBusyTurnId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Save after changes settle, not on every streamed token; save at once when the page is hidden or closed
  useEffect(() => {
    if (!hydrated) return;
    const save = () => saveConversations(conversations);
    const saveIfHidden = () => {
      if (document.visibilityState === "hidden") save();
    };
    const timer = window.setTimeout(save, 400);
    document.addEventListener("visibilitychange", saveIfHidden);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", saveIfHidden);
    };
  }, [conversations, hydrated]);

  // Another tab saved its chats: adopt them, so this tab's next save doesn't overwrite them.
  // shortcut: syncs the whole list, so a change made here less than 400 ms before the other tab saved can be lost; merge per chat if that shows up.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== CONVERSATIONS_KEY) return;
      const incoming = readConversations();
      setConversations((prev) => {
        // Keep this tab's copy of the chat it is answering; the stored copy is behind it
        const busy = busyTurnId ? prev.find((c) => c.turns.some((t) => t.id === busyTurnId)) : undefined;
        if (!busy) return incoming;
        return incoming.some((c) => c.id === busy.id)
          ? incoming.map((c) => (c.id === busy.id ? busy : c))
          : [busy, ...incoming];
      });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [busyTurnId]);

  useEffect(() => {
    if (hydrated) saveActiveId(activeId);
  }, [activeId, hydrated]);

  // Abort any request if the whole app unmounts
  useEffect(() => () => abortRef.current?.abort(), []);

  const patchTurn = useCallback(
    (conversationId: string, turnId: string, patch: Partial<Turn>) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id !== conversationId
            ? c
            : {
                ...c,
                updatedAt: Date.now(),
                turns: c.turns.map((t) => (t.id === turnId ? { ...t, ...patch } : t)),
              }
        )
      );
    },
    []
  );

  const runTurn = useCallback(
    async (conversationId: string, turn: Turn, history: HistoryItem[]) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setBusyTurnId(turn.id);

      let answer = "";
      let finished = false;
      let failed = false;
      let flushTimer: number | null = null;

      // Batch token updates so long answers don't re-render on every token
      const flush = () => {
        if (flushTimer !== null) {
          window.clearTimeout(flushTimer);
          flushTimer = null;
        }
        patchTurn(conversationId, turn.id, { answer });
      };

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: turn.query,
            searchHint: turn.searchHint,
            history,
            // The user's own date, so "today" questions don't use the server's UTC date
            date: new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error || `The request failed with status ${res.status}.`);
        }

        for await (const event of readEvents(res)) {
          switch (event.type) {
            case "status":
              patchTurn(conversationId, turn.id, { searchQuery: event.searchQuery });
              break;
            case "sources":
              patchTurn(conversationId, turn.id, {
                sources: event.sources,
                images: event.images,
                model: event.model,
                status: "writing",
              });
              break;
            case "delta":
              answer += event.content;
              if (flushTimer === null) flushTimer = window.setTimeout(flush, 120);
              break;
            case "error":
              failed = true;
              flush();
              patchTurn(conversationId, turn.id, { status: "error", error: event.message });
              break;
            case "done":
              finished = true;
              break;
          }
        }

        flush();
        if (!failed) {
          if (finished) {
            patchTurn(conversationId, turn.id, { status: "done" });
          } else if (answer.trim()) {
            patchTurn(conversationId, turn.id, {
              status: "error",
              error: "The answer was cut off before it finished. Try again.",
            });
          } else {
            patchTurn(conversationId, turn.id, {
              status: "error",
              error: "The connection closed before an answer arrived. Try again.",
            });
          }
        }
      } catch (err) {
        if (flushTimer !== null) window.clearTimeout(flushTimer);
        if (controller.signal.aborted) {
          patchTurn(conversationId, turn.id, { answer, status: "stopped" });
        } else {
          patchTurn(conversationId, turn.id, { answer, status: "error", error: errorMessage(err) });
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setBusyTurnId(null);
        }
      }
    },
    [patchTurn]
  );

  const ask = useCallback(
    (query: string, options: AskOptions = {}) => {
      const text = query.trim();
      if (!text) return;

      const now = Date.now();
      const turn: Turn = {
        id: uid(),
        query: text,
        searchHint: options.searchHint,
        sources: [],
        images: [],
        answer: "",
        status: "searching",
        createdAt: now,
      };

      const existing = options.newConversation
        ? undefined
        : conversations.find((c) => c.id === activeId);

      if (existing) {
        const history = historyFrom(existing.turns);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === existing.id ? { ...c, updatedAt: now, turns: [...c.turns, turn] } : c
          )
        );
        void runTurn(existing.id, turn, history);
      } else {
        const conversation: Conversation = {
          id: uid(),
          title: text.length > 80 ? `${text.slice(0, 77)}…` : text,
          turns: [turn],
          createdAt: now,
          updatedAt: now,
        };
        setConversations((prev) => [conversation, ...prev]);
        setActiveId(conversation.id);
        void runTurn(conversation.id, turn, []);
      }
    },
    [conversations, activeId, runTurn]
  );

  const retry = useCallback(
    (turnId: string) => {
      const conversation = conversations.find((c) => c.turns.some((t) => t.id === turnId));
      if (!conversation) return;
      const index = conversation.turns.findIndex((t) => t.id === turnId);
      const original = conversation.turns[index];
      const fresh: Turn = {
        ...original,
        searchQuery: undefined,
        sources: [],
        images: [],
        answer: "",
        error: undefined,
        model: undefined,
        status: "searching",
      };
      patchTurn(conversation.id, turnId, fresh);
      void runTurn(conversation.id, fresh, historyFrom(conversation.turns.slice(0, index)));
    },
    [conversations, patchTurn, runTurn]
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const deleteConversation = useCallback(
    (id: string) => {
      const conversation = conversations.find((c) => c.id === id);
      if (conversation?.turns.some((t) => t.id === busyTurnId)) abortRef.current?.abort();
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) setActiveId(null);
    },
    [conversations, activeId, busyTurnId]
  );

  const value = useMemo<ChatContextValue>(() => {
    // Hide saved chats until hydration ends, so the first client render matches the server HTML
    const shown = hydrated ? conversations : [];
    const shownId = hydrated ? activeId : null;
    return {
      hydrated,
      conversations: shown,
      active: shown.find((c) => c.id === shownId) ?? null,
      activeId: shownId,
      busyTurnId,
      ask,
      retry,
      stop,
      setActiveId,
      deleteConversation,
    };
  }, [hydrated, conversations, activeId, busyTurnId, ask, retry, stop, deleteConversation]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext);
  if (!context) throw new Error("useChat must be used inside <ChatProvider>");
  return context;
}

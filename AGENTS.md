<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# HyperLex

HyperLex is a research chat app. A user asks a question; the server searches the web with Tavily, and Google Gemini streams back an answer that cites numbered sources. A second page lists Hacker News stories, each one a starting point for research. Single user, no accounts, no database: chats live in the browser.

## Toolchain

- **bun** is the package manager and script runner (`bun.lock`). Install with `bun add` / `bun add -d`, run scripts with `bun run <script>`.
- Next.js 16.5 App Router on Turbopack, React 19, TypeScript strict, Tailwind CSS **v3** (`tailwind.config.ts`, `@tailwind` directives — v4 syntax does not apply). Imports use the `@/*` alias for `src/*`.
- **Done** means `bun run lint` and `bun run build` both pass. The repo has no test suite.
- The user keeps `bun dev` running on port 3000. Start any server of your own on another port, and stop it by its own PID.
- The user's shell aliases `rm` and `cp` to their interactive forms; pass `-f` so non-interactive commands finish.
- Commits follow Conventional Commits: `feat:`, `fix:`, `refactor:`, `build:`, `chore:`.

## Request flow

1. `src/components/Composer.tsx` (or a suggestion / Hacker News "Research" button) calls `ask()` from `src/context/ChatProvider.tsx`.
2. `ChatProvider` adds a **turn** and POSTs `{ query, searchHint?, history, date }` to `src/app/api/chat/route.ts`.
3. The route validates input, then streams newline-delimited JSON events. Order: `status` (search query chosen) → `sources` → `delta`… → `done`, or `error` at any point. The event union is `StreamEvent` in `src/types/index.ts`; the client parser is `src/lib/stream.ts`.
4. Server steps: a follow-up is rewritten into a standalone search query (`complete()` in `src/server/llm.ts`), `searchWeb()` in `src/server/tavily.ts` fetches sources, then `stream()` writes the answer. Prompts live in `src/server/prompts.ts`.

Route input limits are the trust boundary: `query` and `searchHint` ≤ 2000 chars, `date` ≤ 40, history trimmed by `recentHistory()`. A new request field gets its own check in the route.

## Chat state

`ChatProvider` is the single owner of chat state; components read it through `useChat()`.

- **Turn lifecycle** (`Turn.status`): `searching` → `writing` → `done` | `error` | `stopped`. `done` only after a `done` event; a stream that ends early becomes `error`. Retry resets the turn to `searching`.
- **One request at a time**: `abortRef` holds the live request. A new ask, a retry, Stop, or deleting the chat being answered aborts it, and that turn ends `stopped`.
- **Persistence** (`src/lib/storage.ts`): `localStorage` keys `hyperlex_conversations_v2` and `hyperlex_active_conversation`, newest 50 chats. Saves are debounced 400 ms and also run when the page is hidden. `loadConversations()` turns unfinished turns into `stopped`; `readConversations()` returns them as stored.
- **Hydration**: `hydrated` comes from `useSyncExternalStore` (false on the server and during hydration). Saved chats stay hidden until then, so the first client render matches the server HTML.
- **Cross-tab sync**: a `storage` event replaces this tab's list with the stored one, keeping the chat this tab is still answering.
- Streaming text is flushed to state every 120 ms to bound re-renders of the markdown.

## Answers and citations

- The model cites sources as `[n]`. Source ids are 1-based and equal list position + 1.
- `linkCitations()` (`src/lib/citations.ts`) rewrites citations into `#cite-n` links; `src/components/Answer.tsx` renders those as hover cards. Code spans and existing markdown links are left alone.
- The model ends with `%%FOLLOWUPS%%` followed by three questions; `splitAnswer()` separates them and hides a half-streamed marker.
- The browser sends its local date; the prompt falls back to UTC.

## Secrets and configuration

- Required env: `GEMINI_API_KEY`, `TAVILY_API_KEY`. Optional: `GEMINI_MODEL` (default `gemini-3-flash-preview`), `TAVILY_SEARCH_DEPTH` (`basic` or `advanced`). `.env.example` documents them; values live in `.env.local`, which stays unread and unprinted.
- Everything under `src/server/` imports `server-only`, keeping keys out of the client bundle. New server code goes there with the same import.
- API calls spend the user's free-tier Gemini and Tavily quota. Verify `/api/chat` with invalid-input requests (they return 400 before any API call) unless the user asks for a live run.
- Errors shown to users are short and actionable: map provider failures through `friendlyLLMError()` or `SearchError`.

## UI conventions

- **Theme tokens**: colours are CSS variables in `src/app/globals.css` (`paper`, `surface`, `rail`, `ink`, `muted`, `rule`, `accent`, `marker`, `danger`) exposed as Tailwind colours (`bg-surface`, `text-muted`, `border-rule`). Light and dark values come from `prefers-color-scheme` plus `data-theme` on `<html>` (set by the inline script in `src/app/layout.tsx`). Every new style uses tokens, so both themes work.
- Shared component classes in `globals.css`: `btn-primary`, `btn-secondary`, `btn-quiet`, `icon-button`, `nav-item`, `section-label`, `panel-heading`, `workspace-container`. Reach for these before writing new button or layout styles.
- Fonts: Literata (`font-serif`) for answers and headings, Schibsted Grotesk (`font-sans`) for the interface, both via `next/font`.
- Icons come from `lucide-react` with `aria-hidden="true"`; icon-only buttons carry an `aria-label`.
- Confirmation happens inline: delete uses `src/components/DeleteChatButton.tsx`, which swaps the button for ✓ / ✕ in place. Keep confirmations and choices inside the page (no `window.alert` / `confirm`, popovers or hover tooltips).
- Prefer platform features over dependencies: the mobile menu is a native `<dialog>`; small helpers live in `src/lib/utils.ts`.
- App Router special files exist at `src/app/`: `loading.tsx`, `error.tsx` (uses the 16.5 `retry` prop), `not-found.tsx`. Pages render inside `AppShell` (sidebar + header).

## React rules enforced by lint

`eslint-config-next` includes the React compiler hook rules, and lint fails on them:

- Read and write `ref.current` only in effects and event handlers, never during render.
- Derive values during render or initialise state lazily, instead of calling `setState` synchronously inside an effect.

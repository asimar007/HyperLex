# HyperLex AI

_Your curious companion for smarter web exploration_

Ask a question and HyperLex searches the web, reads what it finds, and writes an answer with numbered citations you can check. Hover a citation to preview its source; the matching source card lights up like a highlighter mark. There is also a live Hacker News feed, where any story is one click away from a sourced summary.

It runs on free API tiers: Google Gemini (through the official `@google/genai` SDK) writes the answers and Tavily searches the web.

## Features

- **Cited answers.** Every claim links to a numbered source. Answers stream in as they are written, and you can stop, retry or regenerate them.
- **Real follow-ups.** Ask "who pays for it?" and HyperLex rewrites it into a standalone search using the conversation so far.
- **Suggested questions.** Each answer ends with three follow-up questions you can ask in one click.
- **Related images** from the search, shown under finished answers.
- **History in your browser.** Conversations are saved locally and listed in the sidebar. Delete one with the trash icon, then confirm with ✓ or cancel with ✕. Open tabs stay in sync.
- **Hacker News.** Top, New, Best, Ask HN and Show HN feeds, with a Research button on every story.
- **Knows your date.** "Today" questions use your local date, not the server's.
- Light and dark mode, mobile layout, keyboard friendly.

## How it works

```text
Browser ──POST /api/chat──▶ API route
                             1. Rewrite a follow-up into a search query (Gemini)
                             2. Search the web (Tavily)
                             3. Stream a cited answer (Gemini)
        ◀── NDJSON events: status → sources → delta… → done | error
```

| Path | What it does |
| --- | --- |
| `src/app/api/chat/route.ts` | Checks the request, runs the three steps above, streams events back |
| `src/server/` | Gemini client (`llm.ts`), Tavily client (`tavily.ts`) and prompts (`prompts.ts`). Server-only, so API keys never reach the browser |
| `src/context/ChatProvider.tsx` | Owns conversations, streaming and saving. An answer keeps streaming even while you browse Hacker News |
| `src/lib/` | Citation parsing, stream reader, `localStorage` helpers, Hacker News client |
| `src/components/` | The interface: shell and sidebar, composer, answer, sources, Hacker News feed |

## Setup

You need [Bun](https://bun.sh), Node.js 20.9 or newer, and two free API keys:

- **Google Gemini** writes the answers. Create a key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey); no credit card needed.
- **Tavily** searches the web. Create a key at [app.tavily.com](https://app.tavily.com).

```bash
git clone https://github.com/asimar007/HyperLex
cd HyperLex
cp .env.example .env.local   # then paste in GEMINI_API_KEY and TAVILY_API_KEY
bun install
bun dev
```

Open <http://localhost:3000>.

### Configuration

Set these in `.env.local`, then restart `bun dev`.

| Variable | Default | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | required | From [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
| `TAVILY_API_KEY` | required | From [app.tavily.com](https://app.tavily.com) |
| `GEMINI_MODEL` | `gemini-3-flash-preview` | Any free-tier model, for example `gemini-3.5-flash-lite` |
| `TAVILY_SEARCH_DEPTH` | `advanced` | `basic` uses fewer Tavily credits |

### Scripts

| Command | What it does |
| --- | --- |
| `bun dev` | Start the dev server on port 3000 |
| `bun run build` | Production build, including type checks |
| `bun run start` | Serve the production build |
| `bun run lint` | Run ESLint |

## When something goes wrong

HyperLex shows a plain message in the answer area:

- **No key, or key rejected**: check `.env.local`, then restart `bun dev`.
- **Rate limit reached**: wait a minute. Free tiers also have daily caps.
- **High demand**: set `GEMINI_MODEL=gemini-3.5-flash-lite` in `.env.local`.
- **Empty search results**: rephrase the question or make it more specific.
- **Answer cut off**: press Try again.

## Privacy

- Conversations are stored only in your browser's `localStorage` (the newest 50). There is no account and no database.
- Your questions and recent conversation are sent to Google Gemini and Tavily to produce answers. On Gemini's free tier, Google may use prompts to improve its products.

## Deploying

The app is a standard Next.js project and deploys anywhere Next.js runs. Add the same environment variables on your host.

`/api/chat` has no login or rate limit, so anyone who finds a public URL can spend your API quota. Keep the deploy private, or turn on your host's rate limiting for `/api/chat`.

## Tech

Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS 3, Google Gen AI SDK (`@google/genai`), react-markdown with remark-gfm, lucide-react icons. Fonts (Literata for answers, Schibsted Grotesk for the interface) are self-hosted with `next/font`, so nothing loads from Google Fonts at runtime.

## Disclaimer

This is a weekend project, not the next billion-dollar startup. Use it, break it, learn from it. Answers can be wrong, so check the sources before relying on anything important.

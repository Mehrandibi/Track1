# Wayfair Shopping Agent (Track 1)

A **Track 1 — Consumer Shopping Experience** agent built on the [Subconscious hackathon starter](https://github.com/subconscious-systems/hack-webapp-starter). Describe what you want in plain English and the agent searches Wayfair with the right filters, returns product cards, and explains tradeoffs.

**Stack:** Next.js · Subconscious (TIM-Qwen3.6) · Vercel AI SDK · Wayfair search via [Unwrangle](https://docs.unwrangle.com/wayfair-search-api/)

**Sponsors:** Wayfair · Subconscious · Baseten · Cloudflare

---

## What it does

- **Natural-language search** — e.g. *"gray sectional for a small apartment under $1200"*
- **Smart filters** — room, style, color, material, budget, sort order
- **Product cards** — price, rating, colors, delivery, Quick Ship
- **Live Wayfair data** — when `UNWRANGLE_API_KEY` is set
- **Demo catalog fallback** — works offline without Unwrangle
- **Room photos** — attach an image and ask for matching furniture

---

## Quick start

**1. Install dependencies**

```bash
pnpm install
```

**2. Set up environment variables**

Create `.env.local` in the project root:

```bash
SUBCONSCIOUS_API_KEY=sky_your_key_here
UNWRANGLE_API_KEY=your_unwrangle_key_here   # optional — enables live Wayfair results
```

| Variable | Required | Where to get it |
|----------|----------|-----------------|
| `SUBCONSCIOUS_API_KEY` | Yes | [subconscious.dev/platform](https://www.subconscious.dev/platform) |
| `UNWRANGLE_API_KEY` | No | [unwrangle.com](https://unwrangle.com) — live product search (10 credits/search) |

Without `UNWRANGLE_API_KEY`, the agent uses a built-in demo catalog and still generates real Wayfair search links.

**3. Run the app**

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## How to use the agent

### Chat mode (recommended)

Best for quick product discovery. Type a description and send.

**Example prompts:**

- *"Gray sectional for a small apartment, budget under $1200"*
- *"Modern farmhouse dining table that seats 6"*
- *"Help me furnish a cozy reading nook under $500"*
- *"Velvet accent chair in emerald green for a mid-century living room"*

The agent will:
1. Parse your description into search filters
2. Call the `searchWayfairProducts` tool
3. Show product cards in the chat
4. Summarize top picks and explain tradeoffs

### Agent mode

Best for multi-step furnishing. Use when you want the agent to search several categories, compare options, and refine over multiple steps (up to 30 tool calls).

**Example prompts:**

- *"Furnish a 400 sq ft studio: sofa, bed, desk, and rug under $2500 total"*
- *"Compare three gray sectionals under $1000 and recommend the best for a family with kids"*
- *"I'm redoing my home office — find a desk, chair, and bookshelf in industrial style"*

### Room photos

1. Click **Image** in the chat input
2. Upload a photo of your room
3. Ask e.g. *"Find furniture that matches this style"*

The agent describes what it sees, then searches for matching products.

### Reading the results

Each search shows:
- **Live** badge — real Wayfair products (Unwrangle API)
- **Demo** badge — built-in catalog fallback
- **Filter chips** — room, color, budget, etc.
- **Browse on Wayfair →** — opens the live search on wayfair.com
- **Product cards** — click any card to open the product on Wayfair

---

## How it works

```
Your message
    ↓
Subconscious LLM (chat or agent mode)
    ↓
searchWayfairProducts tool
    ↓
┌─ UNWRANGLE_API_KEY set? ──────────────────┐
│  YES → Live fetch from wayfair.com         │
│  NO  → Demo catalog in lib/wayfair/        │
└────────────────────────────────────────────┘
    ↓
Product cards + AI summary in chat
```

---

## Project structure

| What | Where |
|------|--------|
| Wayfair search tool | `lib/tools/wayfair-search.ts` |
| Live API client | `lib/wayfair/unwrangle.ts` |
| Search + catalog logic | `lib/wayfair/search.ts` |
| Demo product catalog | `lib/wayfair/catalog.ts` |
| Agent prompts | `lib/agents/index.ts` |
| Product card UI | `components/wayfair-search-results.tsx` |
| Chat UI | `components/chat-app.tsx` |
| API route | `app/api/chat/route.ts` |

### Customize the agent

- **Change shopping behavior** — edit prompts in `lib/agents/index.ts`
- **Add more demo products** — edit `lib/wayfair/catalog.ts`
- **Swap search provider** — replace `lib/wayfair/unwrangle.ts` with another API
- **Adjust tool filters** — edit schema in `lib/tools/wayfair-search.ts`

---

## Deploy

Set environment variables on your host, then:

```bash
pnpm build && pnpm start
```

Works on [Vercel](https://vercel.com), Cloudflare, or any Node host.

**Vercel:** Project Settings → Environment Variables → add `SUBCONSCIOUS_API_KEY` and optionally `UNWRANGLE_API_KEY`.

---

## Links

- [Subconscious Platform](https://www.subconscious.dev/platform) — API keys
- [Subconscious Docs](https://docs.subconscious.dev)
- [Unwrangle Wayfair Search API](https://docs.unwrangle.com/wayfair-search-api/)
- [Hackathon starter repo](https://github.com/subconscious-systems/hack-webapp-starter)
- [Vercel AI SDK — Agents](https://ai-sdk.dev/docs/agents/overview)

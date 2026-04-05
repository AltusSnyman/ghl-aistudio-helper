# GHL Prompt Builder

Generate the perfect prompt for **GoHighLevel AI Studio** — describe your business, pick a style, and get a complete 5-page website prompt ready to paste into GHL's "Build With AI".

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![Claude](https://img.shields.io/badge/Claude_Opus-via_OpenRouter-7C3AED)
![License](https://img.shields.io/badge/License-MIT-blue)

---

## What It Does

1. **You describe your business** — type or dictate (voice input) everything: name, niche, services, pricing, contact details, FAQs
2. **AI extracts structured data** — Claude Opus parses your free text into organized business info
3. **Design system generated** — colors, typography, effects, and component styles matched to your chosen theme
4. **5 pages of marketing copy written** — Home, Services, About, Contact, Booking — all in parallel
5. **Final prompt assembled** — everything compiled into a single GHL-ready prompt (≤50,000 chars)

Copy. Paste into GHL AI Studio. Done.

---

## Features

- **ChatGPT-style input** — no forms, just a big text box. Describe your business naturally
- **🎙 Voice dictation** — click "Use Mic" to speak instead of type (Chrome/Edge)
- **Real-time completeness checklist** — visual hints as you add business name, contacts, services, FAQs
- **6 style presets + Custom** — Modern, Professional, Luxury, Dark, Light, or type your own (e.g. "Harry Potter magical theme")
- **Smart style routing** — presets use the [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) database; custom themes use Claude Opus for creative design systems
- **GHL embed codes** — paste your contact form, calendar, and chat widget embeds; they get placed on the correct pages
- **Live progress tracking** — SSE-powered step-by-step progress with visual feedback
- **Copy & download** — one-click copy to clipboard or download as `.txt`

---

## Quick Start

### Prerequisites

- **Node.js 18+**
- **Python 3** (for the UI/UX Pro Max design system skill)
- **OpenRouter API key** — get one at [openrouter.ai](https://openrouter.ai)

### Installation

```bash
# Clone the repo
git clone https://github.com/AltusSnyman/ghl-aistudio-helper.git
cd ghl-aistudio-helper

# Install dependencies
npm install

# Install the skills (design system + marketing copywriting)
npm run setup

# Configure your API key
cp .env.example .env
# Edit .env and add your OpenRouter API key
```

### Configuration

Edit `.env`:

```env
OPENROUTER_API_KEY=sk-or-v1-your-key-here
PORT=3330
```

### Run

```bash
npm run dev
```

Open **http://localhost:3330** in your browser.

---

## How It Works

```
┌─────────────────────────────┐
│  User describes business    │  ← Type or dictate
│  + picks style + embeds     │
└──────────────┬──────────────┘
               │
       ┌───────▼───────┐
       │  Step 1:       │  Claude Opus extracts structured JSON
       │  Extract Data  │  (name, niche, services, contacts, FAQ)
       └───────┬───────┘
               │
       ┌───────▼───────┐
       │  Step 2:       │  Preset → UI/UX Pro Max Python skill
       │  Design System │  Custom → Claude Opus creative generation
       └───────┬───────┘
               │
       ┌───────▼───────┐
       │  Steps 3-7:   │  5 pages generated in parallel
       │  Copywriting   │  via Claude Opus + Marketing Skill
       └───────┬───────┘
               │
       ┌───────▼───────┐
       │  Step 8:       │  Pure JavaScript — instant, no LLM call
       │  Assembly      │  Plain text output ≤ 50,000 chars
       └───────┬───────┘
               │
       ┌───────▼───────┐
       │  Output:       │  Copy to clipboard or download .txt
       │  GHL Prompt    │  → Paste into GHL AI Studio
       └───────────────┘
```

---

## Project Structure

```
aistudio-helper/
├── server.js                  # Express server + /api/generate SSE endpoint
├── lib/
│   ├── openrouter.js          # OpenRouter (Claude) API client
│   ├── extractor.js           # LLM-based business data extraction
│   ├── designSystem.js        # Design system generation (Python skill + LLM)
│   ├── copywriter.js          # 5-page marketing copy generation
│   └── promptAssembler.js     # Plain-text GHL prompt assembly
├── views/
│   └── index.ejs              # Frontend template
├── public/
│   ├── css/style.css          # Dark theme styles
│   └── js/app.js              # Frontend logic (mic, checklist, SSE)
├── skills/                    # Git-cloned skill repos (not committed)
│   ├── ui-ux-pro-max/         # Design system database + search engine
│   └── marketingskills/       # Copywriting skill instructions
├── output/                    # Generated prompts saved here
├── .env.example               # Environment template
└── package.json
```

---

## Skills / Dependencies

This project uses two external skill repositories:

| Skill | Purpose | Repo |
|-------|---------|------|
| **UI/UX Pro Max** | Design system generation — searchable databases of UI styles, color palettes, font pairings | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| **Marketing Skills** | Copywriting skill — instructions for writing conversion-focused marketing copy | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) |

Both are installed automatically with `npm run setup`.

---

## API

### `POST /api/generate`

Server-Sent Events (SSE) endpoint.

**Request body:**

```json
{
  "businessDescription": "We are GreenScape Landscaping based in Auckland...",
  "style": "Modern",
  "customStyle": "",
  "contactFormEmbed": "<iframe src=\"...\"></iframe>",
  "calendarEmbed": "<iframe src=\"...\"></iframe>",
  "chatWidgetEmbed": "<script src=\"...\"></script>"
}
```

**SSE events:**

| Event type | Description |
|-----------|-------------|
| `progress` | Step updates with `step`, `total`, `message`, `done` |
| `complete` | Final prompt with `prompt`, `charCount`, `maxChars`, `savedAs` |
| `error` | Error with `message` |

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENROUTER_API_KEY` | ✅ | — | Your OpenRouter API key |
| `PORT` | ❌ | `3000` | Server port |

---

## Model

Currently configured to use **`anthropic/claude-opus-4.6`** via OpenRouter for all LLM operations (extraction, custom design systems, copywriting). You can change this in `lib/openrouter.js`.

---

## License

MIT

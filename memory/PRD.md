# THE INVESTMENT TERMINAL — PRD

## Original Problem Statement
Personal single-user investment terminal for Dhruv (25, Montreal mech-eng student, Wealthsimple TFSA, $1,784 invested, $51,637 unused TFSA room, 90/10 invest-vs-trade, 12 holdings, 9-name watchlist). 8 tabs (Dashboard, Portfolio, Trade Journal, Tools, Wisdom Corner, Academy, Goals, Stock Analyser). 3 themes (Dark Mesh default, Claude Warm, Perplexity Light). Premium "Bloomberg meets Linear" feel. localStorage primary + Finnhub free API for stock lookups.

## Architecture
- **Backend (FastAPI + MongoDB)**: minimal `/api/state` GET/POST sync layer + Finnhub proxy at `/api/finnhub/*` (profile, quote, metric, news, news-sentiment, insider-sentiment, recommendation, peers, search). Single user (`USER_ID=dhruv`).
- **Frontend (React + recharts + shadcn/ui)**: localStorage-first via `it_state` key with auto-debounced backend sync. Theme system via CSS variables on `[data-theme]` with pre-render script in `index.html` to prevent flash.
- **Finnhub key**: shared key in backend `.env` (`FINNHUB_API_KEY`). User can override in Settings (localStorage only; forwarded as `?key=` to proxy).

## What's Implemented (April 28, 2026)
- 3-theme switcher (Dark Mesh / Claude Warm / Perplexity Light), Playfair + JetBrains Mono + Syne / DM Sans / Inter typography
- Layout with sticky header (live clock, total portfolio value with %, streak), sidebar with 8 numbered tabs + Settings
- Keyboard shortcuts 1-8 to jump tabs
- **Tab 1 Dashboard**: KPIs (Value/Invested/Return/TFSA), sector allocation pie, holdings heat map, manual fear & greed slider, compound projector with line chart, currency CAD/USD split, daily journal prompt + log, net worth snapshot history with bar chart, daily quote
- **Tab 2 Portfolio**: 4 buckets (Strong Buy / Watchlist Up / Monitor / Potential Sell), 12 seeded holdings with Add/Edit/Delete, conviction stars, sleep test toggle, thesis, alert HIGH/LOW (visual banner when crossed), separate watchlist with 9 seeded names
- **Tab 3 Trade Journal**: log buy/sell with reason/outcome/lesson, win-rate stats, best/worst trades, most-bought ticker, CSV export
- **Tab 4 Tools**: 7 calculators (Position Size 2%-rule, Compound Growth + chart, "What If I Bought?", Dividend Projector + chart, FX Impact, Sell Half, Path to $100K with 3 scenarios)
- **Tab 5 Wisdom Corner**: rotating daily quote (60 curated) + plain-English notes; 8 Legends with full bios + 5 rules + 3 quotes + best book + "applies to YOUR portfolio"; 12 Mental Models with plain English / engineer analogy / Canadian example / common trap; **200-word Dictionary** in 3 tiers with search, mastery checkboxes
- **Tab 6 Academy**: 30 lessons across 5 units (Foundations, Reading the Numbers, Charts, Portfolio Strategy, Psychology), each with plain English + analogy + Canadian example + Legends quote tie-in + 1-question quiz; progress tracker + streak counter
- **Tab 7 Goals**: 8 portfolio milestones ($2K → $1M) with progress bars + ETA based on monthly contribution rate; custom goals with target/deadline; 5-question Investor Archetype quiz with 5 archetypes
- **Tab 8 Stock Analyser**: ticker search → Finnhub profile + quote + metrics + news + sentiment + recommendations → fundamental scorecard with green/yellow/red signals → 15-question conviction questionnaire (Lynch / Graham / Mindset) → scored verdict (Strong Buy / Buy / Proceed Carefully / Not Yet / Do Not Buy) saved to pre-buy log
- **Settings**: theme toggle, Finnhub key (masked), FX rate, account size, TFSA fields, JSON backup/restore, portfolio CSV export/import, danger-zone reset
- Sonner toasts, framer-style fade-up animations, mesh-grid background on Dark Mesh, warm radial vignette on Claude Warm

## Files
- `/app/backend/server.py` — state + Finnhub proxy
- `/app/frontend/src/data/{quotes, legends, mentalModels, dictionary, academy, milestones}.js` — content corpus
- `/app/frontend/src/lib/{storage, finnhub, calculations, seed}.js` — utilities
- `/app/frontend/src/context/{Theme, Data}Context.jsx` — providers
- `/app/frontend/src/components/{Layout, Header, Sidebar, KpiCard, HoldingCard, EmptyState}.jsx`
- `/app/frontend/src/pages/{Dashboard, Portfolio, TradeJournal, Tools, Wisdom, Academy, Goals, StockAnalyser, Settings}.jsx`

## Backlog / Next Phase
- P1: Finnhub WebSocket live quote refresh on Stock Analyser
- P1: Auto-refresh holdings prices via Finnhub batch (one-click "Refresh Prices")
- P2: Portfolio benchmarking vs XEQT total return
- P2: Drawdown chart on net-worth log
- P2: Mobile bottom-tab nav refinement

## Iteration 2 — Feature Additions (April 28, 2026)
- **Refresh Prices** button in header — sequentially calls Finnhub `/quote` for every holding (auto-suffixes `.TO` for TSX/TSXV), updates `currentPrice` with progress toast.
- **Wealthsimple Screenshot Import** — `/api/parse-portfolio` POST endpoint uses Claude Sonnet 4.5 vision (via emergentintegrations) to extract `{ticker, name, shares, avgCost, currentPrice, currency, exchange, sector}` from any brokerage screenshot. Frontend dialog shows editable preview table → "Add Selected" or "Replace All". Manual Add Holding still available.
- **CAD / USD flag** on every HoldingCard (inline SVG, no emoji) + subtle CAD-red / USD-blue background tint for instant visual recall.
- **Live WebSocket quote** on Stock Analyser — connects to `wss://ws.finnhub.io`, subscribes to the looked-up symbol, displays "LIVE" badge + last trade time, updates the price tile in real time.
- **Drawdown chart** on Dashboard net-worth log + max-drawdown KPI.
- **XEQT benchmark card** below net-worth log — compares portfolio total return % vs. XEQT.TO with Δ-alpha indicator.
- **Mobile bottom-tab bar** — sidebar collapses below 880px, top nav becomes a fixed bottom tab bar (column-stacked icon + label, drop shadow).

## Files Added
- `/app/frontend/src/components/CurrencyFlag.jsx`
- `/app/frontend/src/components/ScreenshotImport.jsx`
- `/app/frontend/src/components/BenchmarkCard.jsx`
- `/app/frontend/src/lib/refreshPrices.js`

## Backlog
- P2: Multi-screenshot batch upload (e.g., paginated brokerage views)
- P2: Persist benchmark baseline so XEQT compares since user's first snapshot, not just today's daily move
- P3: PWA install + Apple Watch shortcut for "Snap Net Worth"

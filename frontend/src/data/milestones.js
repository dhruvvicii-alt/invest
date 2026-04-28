/** 8 Portfolio Milestones — $2K to $1M with motivating quotes. */
export const MILESTONES = [
  { value: 2000, label: "$2K", title: "The Beginning", quote: "The journey of a thousand miles begins with one step.", who: "Lao Tzu" },
  { value: 5000, label: "$5K", title: "Habit Formed", quote: "Every action you take is a vote for the type of investor you wish to become.", who: "James Clear (adapted)" },
  { value: 10000, label: "$10K", title: "Discipline Pays", quote: "Five-figure portfolios are built one contribution at a time.", who: "—" },
  { value: 25000, label: "$25K", title: "Compounding Visible", quote: "Time is the friend of the wonderful business.", who: "Warren Buffett" },
  { value: 50000, label: "$50K", title: "Half to Six Figures", quote: "The big money is not in the buying or the selling, but in the waiting.", who: "Charlie Munger" },
  { value: 100000, label: "$100K", title: "The Hardest Hill", quote: "The first $100K is a bitch. After that, it gets easier.", who: "Charlie Munger" },
  { value: 250000, label: "$250K", title: "Quarter Million", quote: "Volatility is the price of admission to performance.", who: "Bill Miller" },
  { value: 1000000, label: "$1M", title: "Seven Figures", quote: "Becoming a millionaire is not the goal — it's the byproduct of doing the right things for a long time.", who: "—" },
];

export const ARCHETYPES = [
  { id: "compounder", name: "The Compounder", desc: "Long horizon, quality bias, low turnover. Sleeps well at night.", legends: ["buffett", "munger", "fisher"] },
  { id: "value", name: "The Value Hunter", desc: "Margin of safety obsessed. Buys when it's ugly.", legends: ["graham", "marks"] },
  { id: "growth", name: "The Growth Seeker", desc: "Hunts tenbaggers and emerging trends. High conviction, high turnover risk.", legends: ["lynch", "fisher"] },
  { id: "indexer", name: "The Indexer", desc: "Bogle disciple. Owns the haystack. Rarely trades.", legends: ["bogle"] },
  { id: "macro", name: "The Macro Strategist", desc: "Thinks in regimes and cycles. Diversifies across uncorrelated bets.", legends: ["dalio", "marks"] },
];

export const ARCHETYPE_QUIZ = [
  { q: "When the market drops 20%, you...", opts: [
    { t: "Buy more aggressively", arch: "value" },
    { t: "Hold and keep auto-investing", arch: "indexer" },
    { t: "Rotate into a different regime", arch: "macro" },
    { t: "Add to your highest-quality names", arch: "compounder" },
    { t: "Look for new high-growth opportunities", arch: "growth" },
  ]},
  { q: "Your dream holding period is...", opts: [
    { t: "Forever", arch: "compounder" },
    { t: "Until intrinsic value is met", arch: "value" },
    { t: "Until growth slows", arch: "growth" },
    { t: "Forever, in an index", arch: "indexer" },
    { t: "Until the regime shifts", arch: "macro" },
  ]},
  { q: "Which sentence sounds most like you?", opts: [
    { t: "I love finding cheap, ugly stocks", arch: "value" },
    { t: "I want to ride the next big trend", arch: "growth" },
    { t: "I want to own great businesses for decades", arch: "compounder" },
    { t: "I trust the market more than myself", arch: "indexer" },
    { t: "I think in scenarios and probabilities", arch: "macro" },
  ]},
  { q: "How many positions feel right?", opts: [
    { t: "5–10 high-conviction", arch: "compounder" },
    { t: "20+ diversified value bets", arch: "value" },
    { t: "10–20 growth picks", arch: "growth" },
    { t: "1–3 ETFs", arch: "indexer" },
    { t: "Across asset classes, not stocks", arch: "macro" },
  ]},
  { q: "What scares you most?", opts: [
    { t: "Permanent loss of capital", arch: "value" },
    { t: "Missing the next 100x", arch: "growth" },
    { t: "Owning a low-quality business", arch: "compounder" },
    { t: "Underperforming the index", arch: "indexer" },
    { t: "A regime change I didn't see coming", arch: "macro" },
  ]},
];

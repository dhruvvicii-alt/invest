/** Seed data for first-time open. Dhruv's portfolio + watchlist. */

export const SEED_HOLDINGS = [
  { id: "h-bam", ticker: "BAM", name: "Brookfield Asset Mgmt", exchange: "TSX", currency: "CAD", sector: "Financials", shares: 2, avgCost: 70, currentPrice: 70, conviction: 4, sleepTest: true, thesis: "Long-duration alt-asset compounder run by Bruce Flatt. 30+ year track record.", category: "Strong Buy", alertHigh: null, alertLow: null },
  { id: "h-cifr", ticker: "CIFR", name: "Cipher Mining", exchange: "NASDAQ", currency: "USD", sector: "Crypto/Mining", shares: 4, avgCost: 19, currentPrice: 19, conviction: 2, sleepTest: false, thesis: "BTC-hashrate beta — speculative; size accordingly.", category: "Monitor", alertHigh: null, alertLow: null },
  { id: "h-csu", ticker: "CSU", name: "Constellation Software", exchange: "TSX", currency: "CAD", sector: "Technology", shares: 0.04, avgCost: 4500, currentPrice: 4500, conviction: 5, sleepTest: true, thesis: "Decentralized acquirer of vertical-market software. Mark Leonard = Buffett of software.", category: "Strong Buy", alertHigh: null, alertLow: null },
  { id: "h-hood", ticker: "HOOD", name: "Robinhood Markets", exchange: "NASDAQ", currency: "USD", sector: "Financials", shares: 14, avgCost: 80, currentPrice: 80, conviction: 4, sleepTest: true, thesis: "Crypto + retail brokerage flywheel; new revenue from Robinhood Gold.", category: "Watchlist Up", alertHigh: null, alertLow: null },
  { id: "h-mda", ticker: "MDA", name: "MDA Space", exchange: "TSX", currency: "CAD", sector: "Aerospace", shares: 4, avgCost: 25, currentPrice: 25, conviction: 3, sleepTest: true, thesis: "Canadian space-systems pure-play — Telesat Lightspeed contract is the catalyst.", category: "Watchlist Up", alertHigh: null, alertLow: null },
  { id: "h-mq", ticker: "MQ", name: "Marqeta", exchange: "NASDAQ", currency: "USD", sector: "Fintech", shares: 2, avgCost: 5, currentPrice: 5, conviction: 2, sleepTest: false, thesis: "Card-issuing API — Block concentration risk + path-to-profit unclear.", category: "Potential Sell", alertHigh: null, alertLow: null },
  { id: "h-msft", ticker: "MSFT", name: "Microsoft", exchange: "NASDAQ", currency: "USD", sector: "Technology", shares: 15, avgCost: 380, currentPrice: 380, conviction: 5, sleepTest: true, thesis: "Azure + Copilot + enterprise moat. Cornerstone position.", category: "Strong Buy", alertHigh: null, alertLow: null },
  { id: "h-nflx", ticker: "NFLX", name: "Netflix", exchange: "NASDAQ", currency: "USD", sector: "Communication", shares: 5, avgCost: 600, currentPrice: 600, conviction: 4, sleepTest: true, thesis: "Streaming winner with ad-tier optionality and FCF inflection.", category: "Watchlist Up", alertHigh: null, alertLow: null },
  { id: "h-nxe", ticker: "NXE", name: "NexGen Energy", exchange: "TSX", currency: "CAD", sector: "Energy/Uranium", shares: 3, avgCost: 9, currentPrice: 9, conviction: 3, sleepTest: false, thesis: "Pure-play Saskatchewan uranium developer (Rook I).", category: "Monitor", alertHigh: null, alertLow: null },
  { id: "h-orac", ticker: "ORAC", name: "Oracle CDR", exchange: "TSX", currency: "CAD", sector: "Technology", shares: 13, avgCost: 30, currentPrice: 30, conviction: 4, sleepTest: true, thesis: "OCI growth + Stargate AI infra exposure via CAD-hedged CDR.", category: "Watchlist Up", alertHigh: null, alertLow: null },
  { id: "h-sgml", ticker: "SGML", name: "Sigma Lithium", exchange: "NASDAQ", currency: "USD", sector: "Materials", shares: 1, avgCost: 14, currentPrice: 14, conviction: 2, sleepTest: false, thesis: "Brazil lithium; survives if EV demand recovers, tight cash position.", category: "Monitor", alertHigh: null, alertLow: null },
  { id: "h-xeqt", ticker: "XEQT", name: "iShares All-Equity ETF", exchange: "TSX", currency: "CAD", sector: "ETF/Diversified", shares: 3, avgCost: 32, currentPrice: 32, conviction: 5, sleepTest: true, thesis: "100% equity globally diversified — set-and-forget core.", category: "Strong Buy", alertHigh: null, alertLow: null },
];

export const SEED_WATCHLIST = [
  { id: "w-cls", ticker: "CLS", name: "Celestica", exchange: "TSX", currency: "CAD", sector: "Tech HW", thesis: "AI server tailwind for Canadian EMS." },
  { id: "w-vst", ticker: "VST", name: "Vistra Energy", exchange: "NYSE", currency: "USD", sector: "Utilities", thesis: "AI data-center power demand." },
  { id: "w-cco", ticker: "CCO", name: "Cameco", exchange: "TSX", currency: "CAD", sector: "Uranium", thesis: "Largest Western uranium producer; nuclear renaissance." },
  { id: "w-na", ticker: "NA", name: "National Bank of Canada", exchange: "TSX", currency: "CAD", sector: "Banks", thesis: "Best-run Big Six; Canadian Western acquisition." },
  { id: "w-xei", ticker: "XEI", name: "iShares Core Cdn High Div", exchange: "TSX", currency: "CAD", sector: "ETF/Income", thesis: "Cdn dividend income; complement to XEQT." },
  { id: "w-su", ticker: "SU", name: "Suncor Energy", exchange: "TSX", currency: "CAD", sector: "Energy", thesis: "Integrated oil; Petro-Canada retail moat; FCF generator." },
  { id: "w-vet", ticker: "VET", name: "Vermilion Energy", exchange: "TSX", currency: "CAD", sector: "Energy", thesis: "European gas exposure; small-cap energy income." },
  { id: "w-usar", ticker: "USAR", name: "USA Rare Earth", exchange: "NASDAQ", currency: "USD", sector: "Materials", thesis: "Strategic minerals; magnet supply-chain reshore play." },
  { id: "w-mp", ticker: "MP", name: "MP Materials", exchange: "NYSE", currency: "USD", sector: "Materials", thesis: "Largest US rare-earth miner; defense supply chain." },
];

export const initialState = () => ({
  holdings: SEED_HOLDINGS,
  watchlist: SEED_WATCHLIST,
  trades: [],
  journal: [], // {date, prompt, response}
  netWorthLog: [], // {date, value, note}
  customGoals: [], // {id, name, target, deadline, current}
  preBuyRecords: [], // saved verdicts from Stock Analyser
  academy: {}, // {lessonId: {complete, quizCorrect, completedAt}}
  dictionary: {}, // {term: {mastered}}
  modelsRead: {},
  legendsRead: {},
  archetype: null,
  fearGreed: 50,
  tfsaRoom: 51637,
  tfsaContributed: 1784,
  streak: { lastOpenDate: null, count: 0 },
  // Lock + profile
  lock: {
    enabled: false, // becomes true once passcode is set
    passcodeHash: null, // SHA-256 hex
    idleMinutes: 15,
  },
  profile: {
    name: "Dhruv",
    photo: null, // base64 data URL or Google picture URL
    email: null, // populated if Google-linked
    googleLinked: false,
  },
  settings: {
    finnhubKey: "",
    fxRate: 1.36, // USD->CAD
    accountSize: 1784,
    autoRefreshEnabled: true,
    autoRefreshMinutes: 5,
    notificationsEnabled: true,
  },
  meta: { createdAt: new Date().toISOString(), seedVersion: 1 },
});

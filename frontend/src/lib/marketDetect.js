/** Detect whether a ticker is TSX (Yahoo) or US (Finnhub). */

const TSX_TICKERS = new Set([
  "BAM", "CSU", "MDA", "NXE", "ORAC", "XEQT",
  "XEI", "XEG", "CCO", "NA", "SU", "VET", "CLS",
  "ATD", "RY", "TD", "CNR", "CP", "BN", "WSP",
  "AEM", "ABX", "TRI", "MFC", "SLF", "POW",
  "BMO", "CM", "BNS", "ENB", "TRP", "CNQ", "T",
  "BCE", "RCI.B", "L", "MG", "QSR", "GIB.A",
  "EMA", "FTS", "H", "AQN", "PPL",
]);

export function detectMarket(input) {
  if (!input) return "US";
  const t = String(input).toUpperCase().trim();
  if (t.endsWith(".TO") || t.endsWith(".V") || t.endsWith(".CN") || t.endsWith(".NE")) return "TSX";
  if (TSX_TICKERS.has(t)) return "TSX";
  return "US";
}

export function toYahooSymbol(input) {
  const t = String(input).toUpperCase().trim();
  if (t.endsWith(".TO") || t.endsWith(".V") || t.endsWith(".CN") || t.endsWith(".NE")) return t;
  return `${t}.TO`;
}

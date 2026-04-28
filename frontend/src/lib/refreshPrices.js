/** Refresh prices for all holdings via Finnhub batch (sequential, throttled). */
import { getQuote } from "@/lib/finnhub";

export async function refreshAllPrices(holdings, state, onProgress) {
  const updated = [];
  for (let i = 0; i < holdings.length; i++) {
    const h = holdings[i];
    if (!h.ticker) { updated.push(h); continue; }
    onProgress?.(i + 1, holdings.length, h.ticker);
    try {
      // Wealthsimple-style ticker → Finnhub: TSX needs ".TO" suffix
      const sym = h.exchange === "TSX" || h.exchange === "TSXV"
        ? `${h.ticker}.TO`
        : h.ticker;
      const q = await getQuote(sym, state);
      if (q?.c && q.c > 0) {
        updated.push({ ...h, currentPrice: q.c });
      } else {
        updated.push(h);
      }
    } catch (e) {
      updated.push(h);
    }
    // Throttle: ~30/min on free Finnhub
    if (i < holdings.length - 1) await new Promise((r) => setTimeout(r, 200));
  }
  return updated;
}

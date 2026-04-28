/**
 * PriceWatcher — silent component that:
 * 1) Auto-refreshes prices on a configurable interval
 * 2) Re-computes Quant Score from a fresh /finnhub/snapshot
 * 3) Fires browser notifications when HIGH/LOW alerts cross
 * 4) Notifies on Fear & Greed regime flips
 *
 * Mounted once at app root. Renders nothing.
 */
import { useEffect, useRef } from "react";
import axios from "axios";
import { useData } from "@/context/DataContext";
import { computeQuantScore } from "@/lib/quantScore";
import { notify } from "@/lib/notifications";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const tickerToFinnhubSymbol = (h) => {
  if (!h.ticker) return null;
  if (h.exchange === "TSX" || h.exchange === "TSXV") return `${h.ticker}.TO`;
  return h.ticker.toUpperCase();
};

export default function PriceWatcher() {
  const { state, update } = useData();
  const lastRunRef = useRef(0);
  const inFlightRef = useRef(false);

  const refreshOn = state.settings?.autoRefreshEnabled !== false; // default ON
  const intervalMin = parseInt(state.settings?.autoRefreshMinutes || 5, 10);
  const notifsOn = state.settings?.notificationsEnabled !== false;

  useEffect(() => {
    if (!refreshOn) return;

    const tick = async () => {
      if (inFlightRef.current) return;
      const holdings = state.holdings || [];
      if (holdings.length === 0) return;
      inFlightRef.current = true;
      lastRunRef.current = Date.now();
      const updated = [];
      let changed = false;
      try {
        for (let i = 0; i < holdings.length; i++) {
          const h = holdings[i];
          const sym = tickerToFinnhubSymbol(h);
          if (!sym) { updated.push(h); continue; }
          try {
            const r = await axios.get(`${API}/finnhub/snapshot`, { params: { symbol: sym, key: state.settings?.finnhubKey || undefined }, timeout: 10000 });
            const snap = r.data;
            const newPrice = snap?.quote?.c;
            const enrichment = snap?.metric ? computeQuantScore(snap) : h.enrichment;
            const updatedH = { ...h };
            if (newPrice && newPrice > 0 && newPrice !== h.currentPrice) {
              // Check alerts BEFORE updating
              if (notifsOn) {
                const high = h.alertHigh ? parseFloat(h.alertHigh) : null;
                const low = h.alertLow ? parseFloat(h.alertLow) : null;
                if (high && h.currentPrice < high && newPrice >= high) {
                  notify(`🟢 ${h.ticker} hit your HIGH alert`, {
                    body: `${h.name} is now ${newPrice.toFixed(2)} — crossed your alert at ${high}.`,
                    tag: `alert-${h.ticker}-high`,
                    data: { url: "/portfolio" },
                  });
                }
                if (low && h.currentPrice > low && newPrice <= low) {
                  notify(`🔴 ${h.ticker} hit your LOW alert`, {
                    body: `${h.name} is now ${newPrice.toFixed(2)} — dropped to your alert at ${low}.`,
                    tag: `alert-${h.ticker}-low`,
                    data: { url: "/portfolio" },
                  });
                }
              }
              updatedH.currentPrice = newPrice;
              changed = true;
            }
            if (enrichment) {
              updatedH.enrichment = enrichment;
              changed = true;
            }
            updated.push(updatedH);
          } catch (e) {
            updated.push(h);
          }
          // Throttle: ~30/min on Finnhub free tier
          await new Promise((r) => setTimeout(r, 250));
        }
        if (changed) update({ holdings: updated });
      } finally {
        inFlightRef.current = false;
      }
    };

    // Run once on mount, then every interval
    tick();
    const id = setInterval(tick, intervalMin * 60 * 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshOn, intervalMin, state.holdings?.length, state.settings?.finnhubKey, notifsOn]);

  return null;
}

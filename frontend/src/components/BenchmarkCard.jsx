/**
 * XEQT Benchmark — compares your portfolio's total return % vs XEQT
 * (or any benchmark ticker) over the same period using user's net worth log
 * + a simple Finnhub quote of XEQT.TO. Approximation, not an exact total-return.
 */
import React, { useEffect, useState } from "react";
import { getQuote } from "@/lib/finnhub";
import { fmtPct } from "@/lib/calculations";
import { TrendingUp, TrendingDown } from "lucide-react";

export default function BenchmarkCard({ state }) {
  const [bench, setBench] = useState(null);
  const [loading, setLoading] = useState(false);
  const [benchTicker] = useState("XEQT.TO");

  const log = state.netWorthLog || [];
  const portfolioStartValue = log.length > 0 ? log[0].value : 0;
  const portfolioCurrentValue = log.length > 0 ? log[log.length - 1].value : 0;
  const portfolioReturn = portfolioStartValue > 0 ? ((portfolioCurrentValue - portfolioStartValue) / portfolioStartValue) * 100 : 0;

  useEffect(() => {
    if (log.length < 2) return;
    setLoading(true);
    getQuote(benchTicker, state)
      .then((q) => {
        // No historical free — show current price as a proxy "live benchmark"
        // Persist baseline only once
        const baseline = state.benchmarkBaseline;
        if (!baseline || baseline.ticker !== benchTicker) {
          setBench({
            current: q.c,
            change: q.dp,
            note: "Today's daily move (live).",
          });
        } else {
          const ret = ((q.c - baseline.price) / baseline.price) * 100;
          setBench({
            current: q.c,
            sinceBaseline: ret,
            change: q.dp,
            note: `Since ${baseline.date}.`,
          });
        }
      })
      .catch(() => setBench(null))
      .finally(() => setLoading(false));
  }, [benchTicker, log.length]);

  if (log.length < 2) return null;

  const beat = bench?.sinceBaseline != null ? portfolioReturn - bench.sinceBaseline : null;

  return (
    <div className="surface" style={{ padding: 18, marginTop: 14 }} data-testid="benchmark-card">
      <div className="kpi-label">vs Benchmark · {benchTicker}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 8 }}>
        <div>
          <div className="text-muted-2" style={{ fontSize: 10 }}>Your Return</div>
          <div className="font-mono tabular" style={{ fontSize: 16, color: portfolioReturn >= 0 ? "var(--green)" : "var(--red)" }}>{fmtPct(portfolioReturn)}</div>
        </div>
        <div>
          <div className="text-muted-2" style={{ fontSize: 10 }}>{benchTicker} {bench?.sinceBaseline != null ? "(period)" : "(today)"}</div>
          <div className="font-mono tabular" style={{ fontSize: 16 }}>
            {loading ? "…" : bench == null ? "—" : fmtPct(bench.sinceBaseline ?? bench.change)}
          </div>
        </div>
        <div>
          <div className="text-muted-2" style={{ fontSize: 10 }}>Δ Alpha</div>
          <div className="font-mono tabular" style={{ fontSize: 16, color: beat == null ? "var(--muted)" : beat >= 0 ? "var(--green)" : "var(--red)" }}>
            {beat == null ? "—" : fmtPct(beat)} {beat != null && (beat >= 0 ? <TrendingUp size={11} style={{ display: "inline" }} /> : <TrendingDown size={11} style={{ display: "inline" }} />)}
          </div>
        </div>
      </div>
      {bench?.note && <div className="text-muted-2" style={{ fontSize: 10, marginTop: 6 }}>{bench.note}</div>}
    </div>
  );
}

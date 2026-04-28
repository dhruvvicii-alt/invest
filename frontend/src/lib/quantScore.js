/**
 * Quantitative sentiment score from Finnhub fundamentals.
 * Pure function — input snapshot, output { score, signal, breakdown }.
 */

export function computeQuantScore(snapshot) {
  const m = snapshot?.metric?.metric || {};
  const q = snapshot?.quote || {};
  let score = 0;
  const breakdown = [];

  // P/E (TTM)
  const pe = m.peTTM;
  if (pe != null && pe > 0) {
    if (pe < 25) { score += 20; breakdown.push({ k: "P/E", v: pe.toFixed(1), pts: 20, note: "cheap" }); }
    else if (pe < 40) { score += 10; breakdown.push({ k: "P/E", v: pe.toFixed(1), pts: 10, note: "fair" }); }
    else { breakdown.push({ k: "P/E", v: pe.toFixed(1), pts: 0, note: "rich" }); }
  }

  // Gross margin
  const gm = m.grossMarginTTM;
  if (gm != null) {
    if (gm > 40) { score += 20; breakdown.push({ k: "Gross Mgn", v: `${gm.toFixed(1)}%`, pts: 20, note: "high" }); }
    else if (gm > 20) { score += 10; breakdown.push({ k: "Gross Mgn", v: `${gm.toFixed(1)}%`, pts: 10, note: "med" }); }
    else { breakdown.push({ k: "Gross Mgn", v: `${gm.toFixed(1)}%`, pts: 0, note: "low" }); }
  }

  // Debt / Equity
  const de = m["totalDebt/totalEquityAnnual"];
  if (de != null) {
    if (de < 0.5) { score += 15; breakdown.push({ k: "D/E", v: de.toFixed(2), pts: 15, note: "low" }); }
    else if (de < 1.5) { score += 5; breakdown.push({ k: "D/E", v: de.toFixed(2), pts: 5, note: "moderate" }); }
    else { breakdown.push({ k: "D/E", v: de.toFixed(2), pts: 0, note: "leveraged" }); }
  }

  // Beta
  const beta = m.beta;
  if (beta != null) {
    if (beta < 1.2) { score += 10; breakdown.push({ k: "Beta", v: beta.toFixed(2), pts: 10, note: "stable" }); }
    else { breakdown.push({ k: "Beta", v: beta.toFixed(2), pts: 0, note: "volatile" }); }
  }

  // Revenue growth (5Y CAGR)
  const rev = m.revenueGrowth5Y;
  if (rev != null) {
    if (rev > 10) { score += 20; breakdown.push({ k: "Rev g 5Y", v: `${rev.toFixed(1)}%`, pts: 20, note: "strong" }); }
    else if (rev > 0) { score += 10; breakdown.push({ k: "Rev g 5Y", v: `${rev.toFixed(1)}%`, pts: 10, note: "positive" }); }
    else { breakdown.push({ k: "Rev g 5Y", v: `${rev.toFixed(1)}%`, pts: 0, note: "declining" }); }
  }

  // 52w position
  const hi = m["52WeekHigh"];
  const lo = m["52WeekLow"];
  if (q.c && hi && lo && hi > lo) {
    const pos = (q.c - lo) / (hi - lo);
    if (pos >= 0.25 && pos <= 0.75) { score += 15; breakdown.push({ k: "52W Pos", v: `${(pos * 100).toFixed(0)}%`, pts: 15, note: "sweet spot" }); }
    else if (pos < 0.25) { score += 5; breakdown.push({ k: "52W Pos", v: `${(pos * 100).toFixed(0)}%`, pts: 5, note: "near low" }); }
    else { breakdown.push({ k: "52W Pos", v: `${(pos * 100).toFixed(0)}%`, pts: 0, note: "near high" }); }
  }

  let signal = "WEAK";
  if (score >= 70) signal = "STRONG";
  else if (score >= 50) signal = "MIXED";

  return {
    score,
    max: 100,
    signal,
    breakdown,
    fetchedAt: new Date().toISOString(),
  };
}

export const signalColor = (signal) => {
  if (signal === "STRONG") return "var(--green)";
  if (signal === "MIXED") return "var(--gold)";
  return "var(--red)";
};

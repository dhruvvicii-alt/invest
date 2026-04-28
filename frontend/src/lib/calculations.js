/** Portfolio + financial math helpers. */

export const fmtMoney = (v, currency = "CAD", digits = 2) => {
  if (v == null || isNaN(v)) return "—";
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  return `${sign}${currency === "USD" ? "US$" : "$"}${abs.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
};

export const fmtPct = (v, digits = 2) => {
  if (v == null || isNaN(v)) return "—";
  return `${v >= 0 ? "+" : ""}${v.toFixed(digits)}%`;
};

export const fmtNum = (v, digits = 2) => {
  if (v == null || isNaN(v)) return "—";
  return v.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
};

export const holdingValue = (h) => (h.shares || 0) * (h.currentPrice || 0);
export const holdingCost = (h) => (h.shares || 0) * (h.avgCost || 0);
export const holdingGain = (h) => holdingValue(h) - holdingCost(h);
export const holdingGainPct = (h) => {
  const c = holdingCost(h);
  if (c === 0) return 0;
  return (holdingGain(h) / c) * 100;
};

export const portfolioStats = (holdings = []) => {
  const totalValue = holdings.reduce((s, h) => s + holdingValue(h), 0);
  const totalCost = holdings.reduce((s, h) => s + holdingCost(h), 0);
  const totalGain = totalValue - totalCost;
  const totalGainPct = totalCost === 0 ? 0 : (totalGain / totalCost) * 100;
  return { totalValue, totalCost, totalGain, totalGainPct };
};

export const compoundGrowth = (principal, monthly, rate, years) => {
  // FV of lump sum + FV of monthly contributions (annuity due, monthly compounding)
  const r = rate / 100 / 12;
  const n = years * 12;
  const fvLump = principal * Math.pow(1 + r, n);
  const fvAnn = monthly * (r === 0 ? n : ((Math.pow(1 + r, n) - 1) / r) * (1 + r));
  return fvLump + fvAnn;
};

export const compoundSeries = (principal, monthly, rate, years) => {
  const arr = [];
  const r = rate / 100 / 12;
  let bal = principal;
  for (let m = 0; m <= years * 12; m++) {
    if (m % 12 === 0) {
      arr.push({ year: m / 12, value: Math.round(bal) });
    }
    bal = bal * (1 + r) + monthly;
  }
  return arr;
};

export const positionSize = (account, riskPct, entry, stop) => {
  const riskDollars = (account * riskPct) / 100;
  const perShare = Math.abs(entry - stop);
  if (perShare === 0) return { shares: 0, riskDollars, positionValue: 0 };
  const shares = Math.floor(riskDollars / perShare);
  return { shares, riskDollars, positionValue: shares * entry };
};

export const yearsToTarget = (current, monthly, rate, target) => {
  const r = rate / 100 / 12;
  let bal = current;
  let m = 0;
  const cap = 12 * 100;
  while (bal < target && m < cap) {
    bal = bal * (1 + r) + monthly;
    m++;
  }
  return m / 12;
};

export const tradeStats = (trades = []) => {
  const closed = trades.filter((t) => t.outcome != null && !isNaN(parseFloat(t.outcome)));
  const wins = closed.filter((t) => parseFloat(t.outcome) > 0);
  const losses = closed.filter((t) => parseFloat(t.outcome) < 0);
  const winRate = closed.length === 0 ? 0 : (wins.length / closed.length) * 100;
  const avgWin = wins.length === 0 ? 0 : wins.reduce((s, t) => s + parseFloat(t.outcome), 0) / wins.length;
  const avgLoss =
    losses.length === 0 ? 0 : losses.reduce((s, t) => s + parseFloat(t.outcome), 0) / losses.length;
  const best =
    closed.length === 0
      ? null
      : closed.reduce((b, t) => (parseFloat(t.outcome) > parseFloat(b.outcome) ? t : b), closed[0]);
  const worst =
    closed.length === 0
      ? null
      : closed.reduce((w, t) => (parseFloat(t.outcome) < parseFloat(w.outcome) ? t : w), closed[0]);
  return { total: trades.length, closed: closed.length, wins: wins.length, losses: losses.length, winRate, avgWin, avgLoss, best, worst };
};

export const sectorAllocations = (holdings = []) => {
  const map = {};
  const total = holdings.reduce((s, h) => s + holdingValue(h), 0);
  holdings.forEach((h) => {
    const sec = h.sector || "Uncategorized";
    map[sec] = (map[sec] || 0) + holdingValue(h);
  });
  return Object.entries(map).map(([name, v]) => ({ name, value: v, pct: total ? (v / total) * 100 : 0 }));
};

export const currencySplit = (holdings = []) => {
  const map = { CAD: 0, USD: 0 };
  holdings.forEach((h) => {
    const c = (h.currency || "CAD").toUpperCase();
    map[c] = (map[c] || 0) + holdingValue(h);
  });
  return map;
};

export const heatColor = (pct) => {
  if (pct >= 25) return "#16a34a";
  if (pct >= 10) return "#22c55e";
  if (pct >= 3) return "#4ade80";
  if (pct >= 0) return "#86efac";
  if (pct >= -3) return "#fca5a5";
  if (pct >= -10) return "#f87171";
  return "#ef4444";
};

export const todayStr = () => new Date().toISOString().slice(0, 10);

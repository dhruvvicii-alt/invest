import React, { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { compoundSeries, compoundGrowth, positionSize, yearsToTarget, fmtMoney, fmtPct, holdingValue } from "@/lib/calculations";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip as RTooltip } from "recharts";

const TABS = ["Position Size", "Compound", "What If?", "Dividend", "FX Impact", "Sell Half", "Path to $100K"];

export default function Tools() {
  const [tab, setTab] = useState(0);
  return (
    <div data-testid="tools-page">
      <div className="page-title">Tools & Calculators</div>
      <div className="page-subtitle">Seven tools for sharper decisions.</div>
      <div className="tabs-row">
        {TABS.map((t, i) => (
          <button key={t} className={i === tab ? "active" : ""} onClick={() => setTab(i)} data-testid={`tool-tab-${i}`}>{i + 1}. {t}</button>
        ))}
      </div>
      {tab === 0 && <PositionSize />}
      {tab === 1 && <Compound />}
      {tab === 2 && <WhatIf />}
      {tab === 3 && <Dividend />}
      {tab === 4 && <FxImpact />}
      {tab === 5 && <SellHalf />}
      {tab === 6 && <Path100K />}
    </div>
  );
}

function PositionSize() {
  const { state } = useData();
  const [account, setAccount] = useState(state.settings?.accountSize || 1784);
  const [risk, setRisk] = useState(2);
  const [entry, setEntry] = useState(100);
  const [stop, setStop] = useState(92);
  const r = positionSize(account, risk, entry, stop);
  return (
    <div className="surface" style={{ padding: 24 }}>
      <h3 className="font-heading" style={{ fontSize: 20, marginBottom: 4 }}>Position Size Calculator</h3>
      <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 18 }}>2% risk rule, default 8% stop. Never risk more than you can lose.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        <Inp label="Account Size ($)" v={account} on={setAccount} />
        <Inp label="Risk %" v={risk} on={setRisk} />
        <Inp label="Entry Price" v={entry} on={setEntry} />
        <Inp label="Stop-Loss Price" v={stop} on={setStop} />
      </div>
      <div className="elevated" style={{ padding: 18, marginTop: 20, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        <Stat label="Max Risk $" v={fmtMoney(r.riskDollars)} />
        <Stat label="Max Shares" v={r.shares} />
        <Stat label="Position Value" v={fmtMoney(r.positionValue)} accent />
      </div>
      <div className="quote-block" style={{ marginTop: 20 }}>"Rule #1: Never lose money. Rule #2: Never forget Rule #1." — Buffett</div>
    </div>
  );
}

function Compound() {
  const [p, setP] = useState(1784);
  const [m, setM] = useState(500);
  const [r, setR] = useState(8);
  const [y, setY] = useState(30);
  const data = useMemo(() => compoundSeries(p, m, r, y), [p, m, r, y]);
  return (
    <div className="surface" style={{ padding: 24 }}>
      <h3 className="font-heading" style={{ fontSize: 20, marginBottom: 18 }}>Compound Growth Calculator</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        <Inp label="Starting $" v={p} on={setP} />
        <Inp label="Monthly $" v={m} on={setM} />
        <Inp label="Annual %" v={r} on={setR} />
        <Inp label="Years" v={y} on={setY} />
      </div>
      <div style={{ height: 250, marginTop: 24 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <XAxis dataKey="year" stroke="var(--muted)" fontSize={10} />
            <YAxis stroke="var(--muted)" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
            <RTooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} formatter={(v) => fmtMoney(v, "CAD", 0)} />
            <Line type="monotone" dataKey="value" stroke="var(--green)" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="elevated" style={{ padding: 18, marginTop: 12 }}>
        <Stat label={`After ${y} years`} v={fmtMoney(compoundGrowth(p, m, r, y), "CAD", 0)} accent />
      </div>
    </div>
  );
}

function WhatIf() {
  const [t, setT] = useState("MSFT");
  const [shares, setShares] = useState(10);
  const [thenPrice, setThen] = useState(50);
  const [nowPrice, setNow] = useState(400);
  const value = shares * nowPrice;
  const cost = shares * thenPrice;
  const gain = value - cost;
  const pct = cost ? (gain / cost) * 100 : 0;
  return (
    <div className="surface" style={{ padding: 24 }}>
      <h3 className="font-heading" style={{ fontSize: 20, marginBottom: 4 }}>"What If I Bought?" Simulator</h3>
      <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 18 }}>Punish your past self productively.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        <Inp label="Ticker" v={t} on={setT} text />
        <Inp label="Shares" v={shares} on={setShares} />
        <Inp label="Past Price" v={thenPrice} on={setThen} />
        <Inp label="Current Price" v={nowPrice} on={setNow} />
      </div>
      <div className="elevated" style={{ padding: 18, marginTop: 20, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        <Stat label="Value Today" v={fmtMoney(value)} />
        <Stat label="Gain $" v={fmtMoney(gain)} accent={gain >= 0} />
        <Stat label="Gain %" v={fmtPct(pct)} accent={pct >= 0} />
      </div>
    </div>
  );
}

function Dividend() {
  const [shares, setShares] = useState(100);
  const [div, setDiv] = useState(2.0);
  const [growth, setGrowth] = useState(7);
  const [years, setYears] = useState(20);
  const data = [];
  let s = shares; let d = div;
  for (let i = 0; i <= years; i++) {
    data.push({ year: i, income: Math.round(s * d) });
    d = d * (1 + growth / 100);
  }
  const cumul = data.reduce((sum, r) => sum + r.income, 0);
  return (
    <div className="surface" style={{ padding: 24 }}>
      <h3 className="font-heading" style={{ fontSize: 20, marginBottom: 18 }}>Dividend Income Projector</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        <Inp label="Shares" v={shares} on={setShares} />
        <Inp label="Annual Dividend $" v={div} on={setDiv} />
        <Inp label="Div Growth %" v={growth} on={setGrowth} />
        <Inp label="Years" v={years} on={setYears} />
      </div>
      <div style={{ height: 220, marginTop: 24 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <XAxis dataKey="year" stroke="var(--muted)" fontSize={10} />
            <YAxis stroke="var(--muted)" fontSize={10} />
            <RTooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} formatter={(v) => fmtMoney(v, "CAD", 0)} />
            <Line type="monotone" dataKey="income" stroke="var(--gold)" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="elevated" style={{ padding: 18, marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Stat label="Year 1 Income" v={fmtMoney(data[1]?.income || 0)} />
        <Stat label={`Income in Year ${years}`} v={fmtMoney(data[years]?.income || 0)} accent />
      </div>
    </div>
  );
}

function FxImpact() {
  const { state } = useData();
  const usdHoldings = (state.holdings || []).filter((h) => (h.currency || "CAD").toUpperCase() === "USD");
  const usdValue = usdHoldings.reduce((s, h) => s + holdingValue(h), 0);
  const [fxNow, setFxNow] = useState(state.settings?.fxRate || 1.36);
  const [fxNew, setFxNew] = useState(1.30);
  const cadNow = usdValue * fxNow;
  const cadNew = usdValue * fxNew;
  const delta = cadNew - cadNow;
  return (
    <div className="surface" style={{ padding: 24 }}>
      <h3 className="font-heading" style={{ fontSize: 20, marginBottom: 4 }}>FX Impact Calculator</h3>
      <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 18 }}>How CAD/USD swings move your portfolio's CAD value.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        <Inp label="USD Holdings $" v={usdValue.toFixed(0)} on={() => {}} />
        <Inp label="Current USD/CAD" v={fxNow} on={setFxNow} />
        <Inp label="Hypothetical USD/CAD" v={fxNew} on={setFxNew} />
      </div>
      <div className="elevated" style={{ padding: 18, marginTop: 20, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <Stat label="CAD Value Now" v={fmtMoney(cadNow)} />
        <Stat label="CAD Value New" v={fmtMoney(cadNew)} />
        <Stat label="Δ from FX alone" v={fmtMoney(delta)} accent={delta >= 0} />
      </div>
    </div>
  );
}

function SellHalf() {
  const [shares, setShares] = useState(10);
  const [cost, setCost] = useState(100);
  const [price, setPrice] = useState(300);
  const value = shares * price;
  const halfShares = shares / 2;
  const halfCash = halfShares * price;
  const remainingValue = halfShares * price;
  const gainOriginal = (price - cost) * shares;
  return (
    <div className="surface" style={{ padding: 24 }}>
      <h3 className="font-heading" style={{ fontSize: 20, marginBottom: 4 }}>"Sell Half" Decision Tool</h3>
      <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 18 }}>De-risk a winner without exiting it.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        <Inp label="Shares" v={shares} on={setShares} />
        <Inp label="Avg Cost" v={cost} on={setCost} />
        <Inp label="Current Price" v={price} on={setPrice} />
      </div>
      <div className="elevated" style={{ padding: 18, marginTop: 20, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        <Stat label="Position Value" v={fmtMoney(value)} />
        <Stat label="Sell Half: Cash" v={fmtMoney(halfCash)} accent />
        <Stat label="Remaining Value" v={fmtMoney(remainingValue)} />
        <Stat label="Total Gain $" v={fmtMoney(gainOriginal)} />
      </div>
      <div className="quote-block" style={{ marginTop: 20 }}>"Cut your losses short, let your winners run." — Lynch. But also: "Sell half, you're never wrong twice."</div>
    </div>
  );
}

function Path100K() {
  const { state } = useData();
  const cur = (state.holdings || []).reduce((s, h) => s + holdingValue(h), 0) || 1784;
  const [monthly, setMonthly] = useState(500);
  const target = 100000;
  const scenarios = [{ rate: 6, label: "Conservative" }, { rate: 9, label: "Realistic" }, { rate: 12, label: "Aggressive" }];
  return (
    <div className="surface" style={{ padding: 24 }}>
      <h3 className="font-heading" style={{ fontSize: 20, marginBottom: 4 }}>Path to $100K</h3>
      <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 18 }}>3 return scenarios, rounded to years.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
        <Inp label="Current $" v={cur.toFixed(0)} on={() => {}} />
        <Inp label="Monthly Add $" v={monthly} on={setMonthly} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginTop: 20 }}>
        {scenarios.map((s) => {
          const yrs = yearsToTarget(cur, monthly, s.rate, target);
          return (
            <div key={s.rate} className="elevated" style={{ padding: 18, textAlign: "center" }}>
              <div className="kpi-label">{s.label} ({s.rate}%)</div>
              <div className="font-mono tabular" style={{ fontSize: 28, color: "var(--accent)", fontWeight: 700 }}>{yrs.toFixed(1)}<span style={{ fontSize: 14, marginLeft: 4 }}>yrs</span></div>
              <div className="text-muted-2" style={{ fontSize: 11, marginTop: 4 }}>To reach $100,000</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Inp({ label, v, on, text }) {
  return (
    <div>
      <label className="kpi-label">{label}</label>
      <input className="it-input" type={text ? "text" : "number"} value={v} onChange={(e) => on(text ? e.target.value : parseFloat(e.target.value) || 0)} />
    </div>
  );
}
function Stat({ label, v, accent }) {
  return (
    <div>
      <div className="kpi-label">{label}</div>
      <div className="font-mono tabular" style={{ fontSize: 22, fontWeight: 600, color: accent ? "var(--accent)" : "var(--text)" }}>{v}</div>
    </div>
  );
}

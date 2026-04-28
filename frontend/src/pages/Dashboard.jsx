import React, { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import KpiCard from "@/components/KpiCard";
import { portfolioStats, sectorAllocations, currencySplit, heatColor, holdingValue, holdingGainPct, fmtMoney, fmtPct, compoundSeries, fmtNum } from "@/lib/calculations";
import { dailyQuote, JOURNAL_PROMPTS } from "@/data/quotes";
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip as RTooltip, BarChart, Bar, AreaChart, Area, ReferenceLine } from "recharts";
import { Slider } from "@/components/ui/slider";
import { Plus, ScrollText } from "lucide-react";
import BenchmarkCard from "@/components/BenchmarkCard";
import { toast } from "sonner";

const COLORS = ["#fbbf24", "#4ade80", "#60a5fa", "#f87171", "#a78bfa", "#22d3ee", "#fb923c", "#34d399", "#f472b6", "#facc15"];

export default function Dashboard() {
  const { state, update } = useData();
  const stats = portfolioStats(state.holdings || []);
  const sectors = useMemo(() => sectorAllocations(state.holdings || []), [state.holdings]);
  const fx = currencySplit(state.holdings || []);
  const fgIdx = state.fearGreed ?? 50;
  const todayPrompt = JOURNAL_PROMPTS[Math.floor(Date.now() / 86400000) % JOURNAL_PROMPTS.length];
  const [response, setResponse] = useState("");
  const quote = dailyQuote();

  const heat = (state.holdings || []).map((h) => ({
    t: h.ticker, v: holdingValue(h), pct: holdingGainPct(h),
  }));

  // Compound projector
  const [horizon, setHorizon] = useState(30);
  const [annualReturn, setAnnualReturn] = useState(8);
  const [monthly, setMonthly] = useState(500);
  const series = useMemo(
    () => compoundSeries(stats.totalValue || 0, monthly, annualReturn, horizon),
    [stats.totalValue, monthly, annualReturn, horizon]
  );

  const tfsaPct = state.tfsaRoom ? (state.tfsaContributed / state.tfsaRoom) * 100 : 0;

  const saveJournal = () => {
    if (!response.trim()) { toast.error("Write something first."); return; }
    const entry = { date: new Date().toISOString(), prompt: todayPrompt, response: response.trim() };
    update({ journal: [entry, ...(state.journal || [])] });
    setResponse("");
    toast.success("Journal entry saved");
  };

  const addNetWorth = () => {
    const v = stats.totalValue;
    const today = new Date().toISOString().slice(0, 10);
    const list = state.netWorthLog || [];
    if (list.find((s) => s.date === today)) { toast.message("Snapshot already taken today"); return; }
    update({ netWorthLog: [...list, { date: today, value: v }] });
    toast.success("Net worth snapshot saved");
  };

  const fgLabel = (v) => v < 25 ? "Extreme Fear" : v < 45 ? "Fear" : v < 55 ? "Neutral" : v < 75 ? "Greed" : "Extreme Greed";
  const fgColor = (v) => v < 25 ? "var(--red)" : v < 45 ? "#fb923c" : v < 55 ? "var(--gold)" : v < 75 ? "#a3e635" : "var(--green)";

  return (
    <div data-testid="dashboard-page">
      <div className="page-title">Good morning, Dhruv.</div>
      <div className="page-subtitle">Here's where your wealth stands as of {new Date().toLocaleDateString("en-CA", { dateStyle: "long" })}.</div>

      <div className="card-grid" style={{ marginBottom: 24 }}>
        <KpiCard testId="kpi-total-value" label="Total Portfolio Value" value={fmtMoney(stats.totalValue)} sub="CAD-equivalent" />
        <KpiCard testId="kpi-total-invested" label="Total Invested" value={fmtMoney(stats.totalCost)} sub={`${(state.holdings || []).length} positions`} />
        <KpiCard testId="kpi-total-gain" label="Total Return" value={`${stats.totalGain >= 0 ? "+" : ""}${fmtMoney(stats.totalGain)}`} sub={fmtPct(stats.totalGainPct)} color={stats.totalGain >= 0 ? "var(--green)" : "var(--red)"} />
        <KpiCard testId="kpi-tfsa-room" label="TFSA Room" value={fmtMoney(state.tfsaRoom - state.tfsaContributed, "CAD", 0)} sub={`${tfsaPct.toFixed(1)}% used`} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 18, marginBottom: 24 }} className="dash-grid">
        {/* Allocation pie */}
        <div className="surface" style={{ padding: 20 }} data-testid="allocation-pie">
          <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>Sector Allocation</div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sectors} dataKey="value" nameKey="name" innerRadius={50} outerRadius={100} paddingAngle={2}>
                  {sectors.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="var(--bg)" />)}
                </Pie>
                <RTooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} formatter={(v) => fmtMoney(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {sectors.map((s, i) => (
              <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontFamily: "var(--font-mono)" }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS[i % COLORS.length] }} />
                {s.name} <span className="text-muted-2">{s.pct.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Fear & Greed */}
        <div className="surface" style={{ padding: 20 }} data-testid="fear-greed">
          <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>Fear & Greed</div>
          <div style={{ textAlign: "center" }}>
            <div className="font-mono tabular" style={{ fontSize: 56, fontWeight: 700, color: fgColor(fgIdx), lineHeight: 1 }}>{fgIdx}</div>
            <div className="font-heading" style={{ fontSize: 18, marginTop: 6, color: fgColor(fgIdx) }}>{fgLabel(fgIdx)}</div>
            <div className="text-muted-2" style={{ fontSize: 11, marginTop: 4 }}>Set manually</div>
          </div>
          <div style={{ marginTop: 16 }}>
            <Slider value={[fgIdx]} max={100} step={1} onValueChange={(v) => update({ fearGreed: v[0] })} data-testid="fear-greed-slider" />
          </div>
        </div>
      </div>

      {/* Heat map */}
      <div className="surface" style={{ padding: 20, marginBottom: 24 }} data-testid="heatmap">
        <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>Holdings Heat Map</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 6 }}>
          {heat.map((h) => (
            <div key={h.t} className="heat-tile" style={{ background: heatColor(h.pct), minHeight: 70 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: "#0a0a0a" }}>{h.t}</div>
              <div style={{ fontSize: 12, color: "#0a0a0a" }}>{fmtPct(h.pct)}</div>
              <div style={{ fontSize: 10, color: "#0a0a0a", marginTop: 2 }}>{fmtMoney(h.v, "CAD", 0)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Compound projector + currency split */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 18, marginBottom: 24 }} className="dash-grid">
        <div className="surface" style={{ padding: 20 }} data-testid="compound-projector">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div className="font-heading" style={{ fontSize: 16 }}>Compound Growth Projector</div>
            <div className="font-mono tabular" style={{ fontSize: 18, color: "var(--green)" }}>
              {fmtMoney(series[series.length - 1]?.value || 0, "CAD", 0)}
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 12 }}>
            <div>
              <div className="kpi-label">Monthly add</div>
              <input type="number" className="it-input" value={monthly} onChange={(e) => setMonthly(parseFloat(e.target.value) || 0)} data-testid="compound-monthly" />
            </div>
            <div>
              <div className="kpi-label">Annual %</div>
              <input type="number" className="it-input" value={annualReturn} onChange={(e) => setAnnualReturn(parseFloat(e.target.value) || 0)} data-testid="compound-rate" />
            </div>
            <div>
              <div className="kpi-label">Years</div>
              <input type="number" className="it-input" value={horizon} onChange={(e) => setHorizon(parseInt(e.target.value) || 0)} data-testid="compound-years" />
            </div>
          </div>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <XAxis dataKey="year" stroke="var(--muted)" fontSize={10} />
                <YAxis stroke="var(--muted)" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
                <RTooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} formatter={(v) => fmtMoney(v, "CAD", 0)} />
                <Line type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface" style={{ padding: 20 }} data-testid="currency-split">
          <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>Currency Exposure</div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12 }}>CAD</span>
              <span className="font-mono tabular" style={{ fontSize: 12 }}>{fmtMoney(fx.CAD || 0, "CAD", 0)}</span>
            </div>
            <div className="progress"><div className="progress-fill" style={{ width: `${stats.totalValue ? ((fx.CAD || 0) / stats.totalValue) * 100 : 0}%` }} /></div>
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12 }}>USD</span>
              <span className="font-mono tabular" style={{ fontSize: 12 }}>{fmtMoney(fx.USD || 0, "USD", 0)}</span>
            </div>
            <div className="progress"><div className="progress-fill" style={{ width: `${stats.totalValue ? ((fx.USD || 0) / stats.totalValue) * 100 : 0}%`, background: "var(--blue)" }} /></div>
          </div>
          <div style={{ marginTop: 14, fontSize: 11, color: "var(--muted-2)", lineHeight: 1.5 }}>
            FX rate in Settings: <span className="font-mono">{state.settings?.fxRate}</span>. Update it to refresh CAD-equivalent values.
          </div>
        </div>
      </div>

      {/* Journal + net worth */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 18 }} className="dash-grid">
        <div className="surface" style={{ padding: 20 }} data-testid="journal-prompt">
          <div className="font-heading" style={{ fontSize: 16, marginBottom: 4, display: "flex", alignItems: "center", gap: 8 }}>
            <ScrollText size={14} /> Today's Prompt
          </div>
          <div style={{ fontSize: 14, color: "var(--text)", marginBottom: 12, fontStyle: "italic", fontFamily: "var(--font-heading)" }}>
            "{todayPrompt}"
          </div>
          <textarea
            className="it-input"
            rows={4}
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder="Your reflection…"
            data-testid="journal-response"
          />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <span className="text-muted-2" style={{ fontSize: 11 }}>{(state.journal || []).length} entries logged</span>
            <button className="btn btn-primary" onClick={saveJournal} data-testid="save-journal">Save Entry</button>
          </div>
          <div style={{ marginTop: 18 }}>
            <div className="quote-block">
              "{quote.q}" <span style={{ display: "block", marginTop: 8, fontSize: 11, color: "var(--muted-2)", fontStyle: "normal", fontFamily: "var(--font-mono)" }}>— {quote.a}</span>
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: "var(--muted-2)", lineHeight: 1.5 }}>
              <strong>Plain English:</strong> {quote.note}
            </div>
          </div>
        </div>

        <div className="surface" style={{ padding: 20 }} data-testid="networth-log">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div className="font-heading" style={{ fontSize: 16 }}>Net Worth Snapshots</div>
            <button className="btn" onClick={addNetWorth} data-testid="add-snapshot">
              <Plus size={12} style={{ display: "inline", marginRight: 4 }} /> Snap
            </button>
          </div>
          {(state.netWorthLog || []).length === 0 ? (
            <div className="text-muted-2" style={{ fontSize: 12, padding: 24, textAlign: "center" }}>No snapshots yet. Click "Snap" to capture today.</div>
          ) : (
            <>
              <div style={{ height: 130 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={state.netWorthLog}>
                    <XAxis dataKey="date" stroke="var(--muted)" fontSize={9} />
                    <YAxis stroke="var(--muted)" fontSize={9} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
                    <RTooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} formatter={(v) => fmtMoney(v)} />
                    <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {/* Drawdown chart */}
              {(state.netWorthLog || []).length > 1 && (() => {
                let peak = 0;
                const dd = state.netWorthLog.map((s) => {
                  peak = Math.max(peak, s.value);
                  const drawdown = peak ? ((s.value - peak) / peak) * 100 : 0;
                  return { date: s.date, drawdown: parseFloat(drawdown.toFixed(2)) };
                });
                const maxDd = Math.min(...dd.map((d) => d.drawdown));
                return (
                  <div style={{ marginTop: 14 }}>
                    <div className="kpi-label" style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Drawdown</span>
                      <span style={{ color: "var(--red)" }}>Max: {maxDd.toFixed(1)}%</span>
                    </div>
                    <div style={{ height: 80, marginTop: 4 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dd}>
                          <XAxis dataKey="date" hide />
                          <YAxis stroke="var(--muted)" fontSize={9} tickFormatter={(v) => `${v}%`} />
                          <RTooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} formatter={(v) => `${v}%`} />
                          <ReferenceLine y={0} stroke="var(--muted)" strokeDasharray="3 3" />
                          <Area type="monotone" dataKey="drawdown" stroke="var(--red)" fill="var(--red)" fillOpacity={0.18} strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })()}
              <div style={{ marginTop: 8, fontSize: 11, color: "var(--muted-2)" }}>
                Latest: {fmtMoney(state.netWorthLog[state.netWorthLog.length - 1]?.value)}
              </div>
              <BenchmarkCard state={state} />
            </>
          )}
        </div>
      </div>

      <style>{`@media(max-width:1100px){.dash-grid{grid-template-columns:1fr !important}}`}</style>
    </div>
  );
}

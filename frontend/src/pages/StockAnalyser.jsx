import React, { useState, useEffect, useRef } from "react";
import { useData } from "@/context/DataContext";
import * as fh from "@/lib/finnhub";
import * as yh from "@/lib/yahoo";
import { detectMarket } from "@/lib/marketDetect";
import { fmtMoney, fmtPct, fmtNum, todayStr } from "@/lib/calculations";
import { computeQuantScore, signalColor } from "@/lib/quantScore";
import { Search, AlertCircle, TrendingUp, TrendingDown, Radio, Activity } from "lucide-react";
import CurrencyFlag from "@/components/CurrencyFlag";
import { toast } from "sonner";

const QUESTIONS = [
  { p: 1, q: "Can you explain what this company does in 2 sentences to a 10-year-old?" },
  { p: 1, q: "Do you understand how it makes money — at the unit level?" },
  { p: 1, q: "Have you used the product, or know someone who depends on it?" },
  { p: 1, q: "Do you know its #1 competitor and why this one might win?" },
  { p: 1, q: "Could you list 3 ways this business could fail in 5 years?" },
  { p: 2, q: "Is the P/E reasonable vs. industry average and growth rate?" },
  { p: 2, q: "Is debt-to-equity manageable (< 1.5 outside finance)?" },
  { p: 2, q: "Has revenue grown for at least 3 of the last 5 years?" },
  { p: 2, q: "Are gross margins stable or expanding?" },
  { p: 2, q: "Does it generate positive free cash flow?" },
  { p: 3, q: "Would you be comfortable holding this for 5 years if the market closed tomorrow?" },
  { p: 3, q: "Is your position size such that a 50% drop wouldn't ruin your portfolio?" },
  { p: 3, q: "Are you buying because of the business — not because it went up recently?" },
  { p: 3, q: "Have you written down a specific thesis you can revisit later?" },
  { p: 3, q: "Do you have a pre-defined sell rule (price, thesis break, time)?" },
];

const RATING_LABEL = {
  strong_buy: { label: "STRONG BUY", color: "var(--green)" },
  buy: { label: "BUY", color: "var(--green)" },
  hold: { label: "HOLD", color: "var(--gold)" },
  underperform: { label: "UNDERPERFORM", color: "var(--red)" },
  sell: { label: "SELL", color: "var(--red)" },
};

export default function StockAnalyser() {
  const { state, update } = useData();
  const [symbol, setSymbol] = useState("");
  const [market, setMarket] = useState("US");           // detected
  const [override, setOverride] = useState(null);        // user-forced
  const [data, setData] = useState(null);                // normalized
  const [extras, setExtras] = useState({ news: [], sentiment: null, recommendation: [] });
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState({});
  const [showVerdict, setShowVerdict] = useState(false);
  const [livePrice, setLivePrice] = useState(null);
  const [wsActive, setWsActive] = useState(false);
  const wsRef = useRef(null);

  const effectiveMarket = override || market;

  useEffect(() => {
    if (!symbol) return;
    setMarket(detectMarket(symbol));
  }, [symbol]);

  // WebSocket only for US (Finnhub)
  useEffect(() => {
    if (!data?.symbol || data.source !== "finnhub") {
      setLivePrice(null);
      setWsActive(false);
      return;
    }
    const key = state.settings?.finnhubKey || "d7oesb9r01qsb7belvcgd7oesb9r01qsb7belvd0";
    const ws = new WebSocket(`wss://ws.finnhub.io?token=${key}`);
    wsRef.current = ws;
    ws.onopen = () => { setWsActive(true); ws.send(JSON.stringify({ type: "subscribe", symbol: data.symbol })); };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "trade" && msg.data?.length) {
          const last = msg.data[msg.data.length - 1];
          setLivePrice({ p: last.p, t: last.t, v: last.v });
        }
      } catch (e) {}
    };
    ws.onclose = () => setWsActive(false);
    ws.onerror = () => setWsActive(false);
    return () => {
      try { ws.send(JSON.stringify({ type: "unsubscribe", symbol: data.symbol })); } catch (e) {}
      ws.close();
    };
  }, [data?.symbol, data?.source, state.settings?.finnhubKey]);

  const lookup = async () => {
    const s = symbol.trim().toUpperCase();
    if (!s) return;
    setLoading(true);
    setData(null); setExtras({ news: [], sentiment: null, recommendation: [] });
    setAnswers({}); setShowVerdict(false); setLivePrice(null);
    try {
      if (effectiveMarket === "TSX") {
        // Yahoo
        const result = await yh.getQuoteSummary(s);
        const norm = yh.normalizeYahoo(result);
        if (!norm?.quote?.c) {
          toast.error("No data found on Yahoo for " + s);
        } else {
          toast.success(`Loaded ${norm.symbol || s} via Yahoo`);
        }
        setData(norm);
      } else {
        // Finnhub
        const [profile, quote, metric, news, sentiment, recommendation, peers] = await Promise.allSettled([
          fh.getProfile(s, state),
          fh.getQuote(s, state),
          fh.getMetric(s, state),
          fh.getNews(s, state, 14),
          fh.getNewsSentiment(s, state),
          fh.getRecommendation(s, state),
          fh.getPeers(s, state),
        ]);
        const norm = yh.normalizeFinnhub({
          symbol: s,
          profile: profile.status === "fulfilled" ? profile.value : null,
          quote: quote.status === "fulfilled" ? quote.value : null,
          metric: metric.status === "fulfilled" ? metric.value : null,
        });
        setExtras({
          news: news.status === "fulfilled" ? news.value : [],
          sentiment: sentiment.status === "fulfilled" ? sentiment.value : null,
          recommendation: recommendation.status === "fulfilled" ? recommendation.value : [],
          peers: peers.status === "fulfilled" ? peers.value : [],
        });
        if (!norm.quote?.c && !norm.name) {
          toast.error("No data — invalid ticker or rate-limited.");
        } else {
          toast.success(`Loaded ${s} via Finnhub`);
        }
        setData(norm);
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || e.message || "Lookup failed");
    } finally {
      setLoading(false);
    }
  };

  // 15-question questionnaire
  const yesCount = Object.values(answers).filter((v) => v === "yes").length;
  const score = (yesCount / QUESTIONS.length) * 100;
  const verdictFor = (s) => {
    if (s >= 85) return { label: "STRONG BUY", cls: "verdict-strong-buy", color: "var(--green)" };
    if (s >= 70) return { label: "BUY", cls: "verdict-buy", color: "var(--blue)" };
    if (s >= 50) return { label: "PROCEED CAREFULLY", cls: "verdict-careful", color: "var(--gold)" };
    if (s >= 30) return { label: "NOT YET", cls: "verdict-not-yet", color: "var(--muted-2)" };
    return { label: "DO NOT BUY", cls: "verdict-no", color: "var(--red)" };
  };
  const submitVerdict = () => {
    if (Object.keys(answers).length < QUESTIONS.length) { toast.error("Answer all 15 questions"); return; }
    setShowVerdict(true);
    const v = verdictFor(score);
    update({
      preBuyRecords: [
        { id: `pb-${Date.now()}`, date: todayStr(), symbol: data?.symbol, score, verdict: v.label, price: data?.quote?.c, source: data?.source },
        ...(state.preBuyRecords || []),
      ],
    });
    toast.success("Verdict saved");
  };
  const verdict = verdictFor(score);

  const fund = data?.fundamentals || {};
  const range52 = data?.quote?.c && fund.week52High && fund.week52Low
    ? Math.max(0, Math.min(100, ((data.quote.c - fund.week52Low) / (fund.week52High - fund.week52Low)) * 100))
    : null;

  const fundamentals = data ? [
    { label: "P/E (TTM)", v: fund.pe, good: (x) => x > 0 && x < 25, mid: (x) => x < 40, fmt: (x) => fmtNum(x, 1), hint: "<25 ideal, <40 ok, >40 expensive" },
    { label: "Beta", v: fund.beta, good: (x) => x < 1.2, mid: (x) => x < 1.8, fmt: (x) => fmtNum(x, 2), hint: "<1.2 stable, >1.8 volatile" },
    { label: "Rev Growth", v: fund.revGrowth, good: (x) => x > 10, mid: (x) => x > 0, fmt: (x) => `${fmtNum(x, 1)}%`, hint: ">10% strong" },
    { label: "Gross Margin", v: fund.grossMargin, good: (x) => x > 40, mid: (x) => x > 20, fmt: (x) => `${fmtNum(x, 1)}%`, hint: ">40% high quality" },
    { label: "ROE", v: fund.roe, good: (x) => x > 15, mid: (x) => x > 5, fmt: (x) => `${fmtNum(x, 1)}%`, hint: ">15% efficient" },
    { label: "Debt/Equity", v: fund.debtEquity, good: (x) => x < 0.5, mid: (x) => x < 1.5, fmt: (x) => fmtNum(x, 2), hint: "<0.5 conservative" },
    { label: "Div Yield", v: fund.dividendYield, good: (x) => x > 2, mid: (x) => x > 0.5, fmt: (x) => `${fmtNum(x, 2)}%`, hint: ">2% income-friendly" },
    { label: "EPS", v: fund.eps, good: (x) => x > 0, mid: () => false, fmt: (x) => fmtNum(x, 2), hint: ">0 profitable" },
  ] : [];

  const quant = data?.quote && data?.fundamentals
    ? computeQuantScore({ quote: data.quote, metric: { metric: {
        peTTM: fund.pe, beta: fund.beta, revenueGrowth5Y: fund.revGrowth,
        grossMarginTTM: fund.grossMargin, "totalDebt/totalEquityAnnual": fund.debtEquity,
        "52WeekHigh": fund.week52High, "52WeekLow": fund.week52Low,
      } } })
    : null;

  const analyst = data?.analyst;
  const ratingMeta = analyst?.rating ? RATING_LABEL[analyst.rating] : null;

  return (
    <div data-testid="stock-analyser-page">
      <div className="page-title">Stock Analyser</div>
      <div className="page-subtitle">Live data + a 15-question conviction check. <span className="font-mono" style={{ fontSize: 11 }}>🇺🇸 US via Finnhub · 🇨🇦 TSX via Yahoo Finance</span></div>

      <div className="surface" style={{ padding: 18, marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: 1, position: "relative", minWidth: 250 }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
            <input className="it-input" style={{ paddingLeft: 32 }} placeholder="Enter ticker (MSFT, AAPL, BAM, NXE, XEQT…)" value={symbol} onChange={(e) => setSymbol(e.target.value)} onKeyDown={(e) => e.key === "Enter" && lookup()} data-testid="ticker-input" />
          </div>

          {symbol.trim() && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }} data-testid="market-badge">
              <span className="chip" style={{ borderColor: effectiveMarket === "TSX" ? "var(--red)" : "var(--blue)", color: effectiveMarket === "TSX" ? "var(--red)" : "var(--blue)" }}>
                <CurrencyFlag currency={effectiveMarket === "TSX" ? "CAD" : "USD"} size={14} />
                <span style={{ marginLeft: 6 }}>{effectiveMarket === "TSX" ? "TSX · Yahoo" : "US · Finnhub"}</span>
              </span>
              <div className="chip" style={{ display: "flex", gap: 2, padding: 2 }}>
                <button className="btn btn-ghost" style={{ padding: "2px 8px", fontSize: 10, background: effectiveMarket === "US" ? "var(--accent)" : "transparent", color: effectiveMarket === "US" ? "var(--bg)" : "var(--muted-2)", border: "none", borderRadius: 4 }} onClick={() => setOverride("US")} data-testid="market-us">US</button>
                <button className="btn btn-ghost" style={{ padding: "2px 8px", fontSize: 10, background: effectiveMarket === "TSX" ? "var(--accent)" : "transparent", color: effectiveMarket === "TSX" ? "var(--bg)" : "var(--muted-2)", border: "none", borderRadius: 4 }} onClick={() => setOverride("TSX")} data-testid="market-tsx">TSX</button>
              </div>
            </div>
          )}

          <button className="btn btn-primary" onClick={lookup} disabled={loading} data-testid="lookup-btn">{loading ? "Loading…" : "Analyse"}</button>
        </div>
        {!state.settings?.finnhubKey && effectiveMarket === "US" && (
          <div className="text-muted-2" style={{ fontSize: 11, marginTop: 8 }}>
            <AlertCircle size={11} style={{ display: "inline", marginRight: 4 }} /> Using shared Finnhub key. Add your own in Settings for higher rate limits.
          </div>
        )}
        {effectiveMarket === "TSX" && (
          <div className="text-muted-2" style={{ fontSize: 11, marginTop: 8 }}>
            <AlertCircle size={11} style={{ display: "inline", marginRight: 4 }} /> TSX tickers fetched from Yahoo Finance — no key required. Includes analyst consensus + 12-month target price.
          </div>
        )}
      </div>

      {data && (
        <div className="fade-up">
          <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="data-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 14 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <CurrencyFlag currency={data.currency || (data.source === "yahoo" ? "CAD" : "USD")} size={22} />
                  <div className="font-heading" style={{ fontSize: 32, fontWeight: 700 }}>{data.name || data.symbol}</div>
                </div>
                <div className="text-muted-2" style={{ fontSize: 13, marginTop: 4 }}>
                  {data.symbol} · {data.exchange || (data.source === "yahoo" ? "TSX" : "—")} · {data.industry || "—"} · <span className="font-mono" style={{ color: data.source === "yahoo" ? "var(--red)" : "var(--blue)" }}>{data.source === "yahoo" ? "Yahoo Finance" : "Finnhub"}</span>
                </div>
                {data.weburl && <a href={data.weburl} target="_blank" rel="noreferrer" className="text-accent" style={{ fontSize: 11 }}>{data.weburl}</a>}
                {data.description && <div style={{ fontSize: 12, color: "var(--muted-2)", marginTop: 8, maxWidth: 600, lineHeight: 1.5 }}>{data.description}</div>}
              </div>
              {data.quote && (
                <div style={{ textAlign: "right" }}>
                  <div className="font-mono tabular" style={{ fontSize: 36, fontWeight: 700, color: livePrice ? "var(--green)" : "var(--text)" }} data-testid="analyser-price">
                    {data.currency === "CAD" ? "C$" : "$"}{fmtNum(livePrice?.p ?? data.quote.c, 2)}
                  </div>
                  <div className="font-mono tabular" style={{ fontSize: 14, color: data.quote.dp >= 0 ? "var(--green)" : "var(--red)" }}>
                    {data.quote.dp >= 0 ? <TrendingUp size={12} style={{ display: "inline" }} /> : <TrendingDown size={12} style={{ display: "inline" }} />} {fmtNum(data.quote.d, 2)} ({fmtPct(data.quote.dp)})
                  </div>
                  <div className="text-muted-2" style={{ fontSize: 11 }}>
                    O {fmtNum(data.quote.o)} · H {fmtNum(data.quote.h)} · L {fmtNum(data.quote.l)}
                  </div>
                  {wsActive && (
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4, fontSize: 10, color: "var(--green)", fontFamily: "var(--font-mono)" }} data-testid="ws-indicator">
                      <Radio size={10} className="alert-pulse" /> LIVE {livePrice?.t ? new Date(livePrice.t).toLocaleTimeString("en-CA", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : ""}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--muted-2)", flexWrap: "wrap" }}>
              {data.marketCap && <div>Market Cap <span className="font-mono" style={{ color: "var(--text)" }}>{data.currency === "CAD" ? "C$" : "$"}{fmtNum(data.marketCap / 1e9, 2)}B</span></div>}
              {data.shareOutstanding && <div>Shares Out <span className="font-mono" style={{ color: "var(--text)" }}>{fmtNum(data.shareOutstanding, 0)}M</span></div>}
              {data.country && <div>HQ <span className="font-mono" style={{ color: "var(--text)" }}>{data.country}</span></div>}
              {fund.avgVolume && <div>Avg Vol <span className="font-mono" style={{ color: "var(--text)" }}>{fmtNum(fund.avgVolume / 1e6, 2)}M</span></div>}
            </div>
            {range52 != null && (
              <div style={{ marginTop: 14 }}>
                <div className="text-muted-2" style={{ fontSize: 11, marginBottom: 4, display: "flex", justifyContent: "space-between" }}>
                  <span>52W Low {data.currency === "CAD" ? "C$" : "$"}{fmtNum(fund.week52Low, 2)}</span>
                  <span>52W High {data.currency === "CAD" ? "C$" : "$"}{fmtNum(fund.week52High, 2)}</span>
                </div>
                <div className="range-bar"><div className="range-fill" style={{ width: "100%" }} /><div className="range-marker" style={{ left: `${range52}%` }} /></div>
              </div>
            )}
          </div>

          {/* Quant + Analyst row */}
          {(quant || ratingMeta) && (
            <div style={{ display: "grid", gridTemplateColumns: quant && ratingMeta ? "1fr 1fr" : "1fr", gap: 18, marginBottom: 18 }} className="dash-grid">
              {quant && (
                <div className="surface" style={{ padding: 24 }} data-testid="quant-panel">
                  <div className="kpi-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Activity size={11} /> Quant Sentiment
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 6 }}>
                    <span className="font-mono tabular" style={{ fontSize: 36, fontWeight: 700, color: signalColor(quant.signal) }}>{quant.score}</span>
                    <span style={{ fontSize: 14, color: "var(--muted-2)" }}>/ 100</span>
                    <span className="chip" style={{ marginLeft: 8, borderColor: signalColor(quant.signal), color: signalColor(quant.signal) }}>{quant.signal}</span>
                  </div>
                  <div style={{ display: "grid", gap: 4, marginTop: 12 }}>
                    {quant.breakdown.map((b, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontFamily: "var(--font-mono)" }}>
                        <span style={{ color: "var(--muted-2)" }}>{b.k}: {b.v}</span>
                        <span style={{ color: b.pts > 0 ? "var(--green)" : "var(--muted)" }}>+{b.pts} <span style={{ color: "var(--muted-2)", fontStyle: "italic" }}>{b.note}</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {ratingMeta && (
                <div className="surface" style={{ padding: 24 }} data-testid="analyst-panel">
                  <div className="kpi-label">Analyst Consensus (Yahoo)</div>
                  <div className="font-heading" style={{ fontSize: 32, fontWeight: 700, color: ratingMeta.color, marginTop: 6 }}>{ratingMeta.label}</div>
                  <div className="text-muted-2" style={{ fontSize: 13, marginTop: 4 }}>{analyst.count} analyst{analyst.count > 1 ? "s" : ""}</div>
                  {analyst.target && (
                    <div style={{ marginTop: 14 }}>
                      <div className="kpi-label">12-month Target</div>
                      <div className="font-mono tabular" style={{ fontSize: 22, fontWeight: 600 }}>{data.currency === "CAD" ? "C$" : "$"}{fmtNum(analyst.target, 2)}</div>
                      {data.quote?.c && (
                        <div className="text-muted-2" style={{ fontSize: 11 }}>
                          {analyst.target > data.quote.c ? <span style={{ color: "var(--green)" }}>+{fmtNum(((analyst.target - data.quote.c) / data.quote.c) * 100, 1)}% upside</span> : <span style={{ color: "var(--red)" }}>{fmtNum(((analyst.target - data.quote.c) / data.quote.c) * 100, 1)}%</span>}
                          {analyst.targetLow && analyst.targetHigh && <span> · range {fmtNum(analyst.targetLow, 0)}–{fmtNum(analyst.targetHigh, 0)}</span>}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Fundamental scorecard */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
            <div className="font-heading" style={{ fontSize: 18, marginBottom: 12 }}>Fundamental Scorecard</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
              {fundamentals.map((f) => {
                const v = f.v;
                const sig = v == null ? "muted" : f.good(v) ? "green" : f.mid(v) ? "gold" : "red";
                const color = sig === "green" ? "var(--green)" : sig === "gold" ? "var(--gold)" : sig === "red" ? "var(--red)" : "var(--muted)";
                return (
                  <div key={f.label} className="elevated" style={{ padding: 12, borderLeft: `3px solid ${color}` }}>
                    <div className="kpi-label">{f.label}</div>
                    <div className="font-mono tabular" style={{ fontSize: 18, color, fontWeight: 600 }}>{v == null ? "—" : f.fmt(v)}</div>
                    <div className="text-muted-2" style={{ fontSize: 10, marginTop: 2 }}>{f.hint}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Finnhub-only: Sentiment + Recommendations + News */}
          {data.source === "finnhub" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }} className="dash-grid">
                <div className="surface" style={{ padding: 24 }}>
                  <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>News Sentiment</div>
                  {extras.sentiment ? (
                    <div style={{ fontSize: 13 }}>
                      <Row label="Bullish %" v={fmtPct((extras.sentiment.sentiment?.bullishPercent || 0) * 100)} good />
                      <Row label="Bearish %" v={fmtPct((extras.sentiment.sentiment?.bearishPercent || 0) * 100)} bad />
                      <Row label="Buzz vs Avg" v={fmtNum(extras.sentiment.buzz?.buzz, 2)} />
                      <Row label="Articles" v={fmtNum(extras.sentiment.buzz?.articlesInLastWeek, 0)} />
                    </div>
                  ) : <div className="text-muted-2" style={{ fontSize: 12 }}>Sentiment unavailable.</div>}
                </div>
                <div className="surface" style={{ padding: 24 }}>
                  <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>Analyst Recommendations</div>
                  {extras.recommendation?.length > 0 ? (
                    <div style={{ display: "grid", gap: 6 }}>
                      {extras.recommendation.slice(0, 3).map((r) => (
                        <div key={r.period} className="elevated" style={{ padding: 10, fontSize: 12 }}>
                          <div className="font-mono" style={{ marginBottom: 4 }}>{r.period}</div>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <span className="chip green">SB {r.strongBuy}</span>
                            <span className="chip blue">B {r.buy}</span>
                            <span className="chip">H {r.hold}</span>
                            <span className="chip">S {r.sell}</span>
                            <span className="chip red">SS {r.strongSell}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <div className="text-muted-2" style={{ fontSize: 12 }}>No recommendations.</div>}
                </div>
              </div>
              <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
                <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>Recent News</div>
                {extras.news?.length > 0 ? (
                  <div style={{ display: "grid", gap: 10 }}>
                    {extras.news.slice(0, 5).map((n) => (
                      <a key={n.id} href={n.url} target="_blank" rel="noreferrer" className="elevated" style={{ padding: 12, textDecoration: "none", color: "inherit", display: "block" }}>
                        <div className="font-mono" style={{ fontSize: 10, color: "var(--muted-2)" }}>{n.source} · {new Date(n.datetime * 1000).toLocaleDateString()}</div>
                        <div className="font-heading" style={{ fontSize: 14, marginTop: 4, fontWeight: 600 }}>{n.headline}</div>
                        <div style={{ fontSize: 12, color: "var(--muted-2)", marginTop: 4, lineHeight: 1.4 }}>{(n.summary || "").slice(0, 200)}…</div>
                      </a>
                    ))}
                  </div>
                ) : <div className="text-muted-2" style={{ fontSize: 12 }}>No recent news.</div>}
              </div>
            </>
          )}

          {/* Questionnaire — same for both sources */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="questionnaire">
            <div className="font-heading" style={{ fontSize: 18, marginBottom: 4 }}>Should I Buy? — 15 Questions</div>
            <div className="text-muted-2" style={{ fontSize: 12, marginBottom: 18 }}>Be ruthlessly honest. The market doesn't care if you lie to yourself.</div>
            {[1, 2, 3].map((part) => (
              <div key={part} style={{ marginBottom: 18 }}>
                <div className="kpi-label" style={{ color: "var(--accent)" }}>
                  Part {part} — {part === 1 ? "Lynch Test (do you understand the business?)" : part === 2 ? "Graham Test (do the numbers make sense?)" : "Mindset Test (is your conviction real?)"}
                </div>
                {QUESTIONS.filter((q) => q.p === part).map((q) => {
                  const idx = QUESTIONS.indexOf(q);
                  return (
                    <div key={idx} className="elevated" style={{ padding: 12, marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                      <div style={{ fontSize: 13, flex: 1 }}>{idx + 1}. {q.q}</div>
                      <div style={{ display: "flex", gap: 4 }}>
                        {["yes", "no"].map((v) => (
                          <button key={v} className={`btn ${answers[idx] === v ? (v === "yes" ? "btn-primary" : "btn-danger") : ""}`} style={{ padding: "4px 12px", fontSize: 11 }} onClick={() => setAnswers({ ...answers, [idx]: v })} data-testid={`q-${idx}-${v}`}>
                            {v.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
              <div className="text-muted-2" style={{ fontSize: 12 }}>{Object.keys(answers).length} / 15 answered</div>
              <button className="btn btn-primary" onClick={submitVerdict} disabled={Object.keys(answers).length < QUESTIONS.length} data-testid="submit-verdict">Get Verdict</button>
            </div>
          </div>

          {showVerdict && (
            <div className={`surface fade-up ${verdict.cls}`} style={{ padding: 32, borderWidth: 2 }} data-testid="verdict-card">
              <div className="kpi-label">Verdict</div>
              <div className="font-heading" style={{ fontSize: 40, fontWeight: 800, color: verdict.color, marginTop: 4 }}>{verdict.label}</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 6 }}>
                <span className="font-mono tabular" style={{ fontSize: 22, color: verdict.color }}>{score.toFixed(0)}</span>
                <span className="text-muted-2" style={{ fontSize: 13 }}>/ 100 · {yesCount} of 15 yes</span>
              </div>
              {quant && (
                <div className="text-muted-2" style={{ fontSize: 13, marginTop: 8 }}>
                  Quant says <strong style={{ color: signalColor(quant.signal) }}>{quant.signal} ({quant.score}/100)</strong> — your conviction says <strong style={{ color: verdict.color }}>{verdict.label}</strong>.
                  {Math.abs(quant.score - score) > 25 && <span> Big gap — re-read your "no" answers.</span>}
                </div>
              )}
              <div className="quote-block" style={{ marginTop: 18 }}>
                {score >= 70 ? "\"It is far better to buy a wonderful company at a fair price than a fair company at a wonderful price.\" — Buffett" :
                 score >= 50 ? "\"The four most dangerous words in investing are: this time it's different.\" — Templeton" :
                 "\"Risk comes from not knowing what you are doing.\" — Buffett"}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, v, good, bad }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
      <span className="text-muted-2">{label}</span>
      <span className="font-mono tabular" style={{ color: good ? "var(--green)" : bad ? "var(--red)" : "var(--text)" }}>{v}</span>
    </div>
  );
}

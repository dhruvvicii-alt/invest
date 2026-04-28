import React, { useState, useEffect, useRef } from "react";
import { useData } from "@/context/DataContext";
import * as fh from "@/lib/finnhub";
import { fmtMoney, fmtPct, fmtNum, todayStr } from "@/lib/calculations";
import { Search, AlertCircle, TrendingUp, TrendingDown, Radio } from "lucide-react";
import { toast } from "sonner";

const QUESTIONS = [
  // Part 1: Lynch Test
  { p: 1, q: "Can you explain what this company does in 2 sentences to a 10-year-old?" },
  { p: 1, q: "Do you understand how it makes money — at the unit level?" },
  { p: 1, q: "Have you used the product, or know someone who depends on it?" },
  { p: 1, q: "Do you know its #1 competitor and why this one might win?" },
  { p: 1, q: "Could you list 3 ways this business could fail in 5 years?" },
  // Part 2: Graham Test
  { p: 2, q: "Is the P/E reasonable vs. industry average and growth rate?" },
  { p: 2, q: "Is debt-to-equity manageable (< 1.5 outside finance)?" },
  { p: 2, q: "Has revenue grown for at least 3 of the last 5 years?" },
  { p: 2, q: "Are gross margins stable or expanding?" },
  { p: 2, q: "Does it generate positive free cash flow?" },
  // Part 3: Mindset Test
  { p: 3, q: "Would you be comfortable holding this for 5 years if the market closed tomorrow?" },
  { p: 3, q: "Is your position size such that a 50% drop wouldn't ruin your portfolio?" },
  { p: 3, q: "Are you buying because of the business — not because it went up recently?" },
  { p: 3, q: "Have you written down a specific thesis you can revisit later?" },
  { p: 3, q: "Do you have a pre-defined sell rule (price, thesis break, time)?" },
];

export default function StockAnalyser() {
  const { state, update } = useData();
  const [symbol, setSymbol] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState({});
  const [showVerdict, setShowVerdict] = useState(false);
  const [livePrice, setLivePrice] = useState(null);
  const [wsActive, setWsActive] = useState(false);
  const wsRef = useRef(null);

  // WebSocket: live trades for the loaded symbol
  useEffect(() => {
    if (!data?.symbol) return;
    const key = state.settings?.finnhubKey || "d7oesb9r01qsb7belvcgd7oesb9r01qsb7belvd0";
    const ws = new WebSocket(`wss://ws.finnhub.io?token=${key}`);
    wsRef.current = ws;
    ws.onopen = () => {
      setWsActive(true);
      ws.send(JSON.stringify({ type: "subscribe", symbol: data.symbol }));
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "trade" && msg.data && msg.data.length > 0) {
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
      setLivePrice(null);
      setWsActive(false);
    };
  }, [data?.symbol, state.settings?.finnhubKey]);

  const lookup = async () => {
    const s = symbol.trim().toUpperCase();
    if (!s) return;
    setLoading(true);
    setData(null);
    setAnswers({});
    setShowVerdict(false);
    try {
      const [profile, quote, metric, news, sentiment, recommendation, peers] = await Promise.allSettled([
        fh.getProfile(s, state),
        fh.getQuote(s, state),
        fh.getMetric(s, state),
        fh.getNews(s, state, 14),
        fh.getNewsSentiment(s, state),
        fh.getRecommendation(s, state),
        fh.getPeers(s, state),
      ]);
      const result = {
        symbol: s,
        profile: profile.status === "fulfilled" ? profile.value : null,
        quote: quote.status === "fulfilled" ? quote.value : null,
        metric: metric.status === "fulfilled" ? metric.value : null,
        news: news.status === "fulfilled" ? news.value : [],
        sentiment: sentiment.status === "fulfilled" ? sentiment.value : null,
        recommendation: recommendation.status === "fulfilled" ? recommendation.value : [],
        peers: peers.status === "fulfilled" ? peers.value : [],
      };
      if (!result.profile?.name && !result.quote?.c) {
        toast.error("No data — invalid ticker or rate-limited.");
      } else {
        toast.success(`Loaded ${s}`);
      }
      setData(result);
    } catch (e) {
      toast.error(e.response?.data?.detail || e.message || "Lookup failed");
    } finally {
      setLoading(false);
    }
  };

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
    if (Object.keys(answers).length < QUESTIONS.length) { toast.error("Answer all 15 questions first"); return; }
    setShowVerdict(true);
    const v = verdictFor(score);
    update({
      preBuyRecords: [
        { id: `pb-${Date.now()}`, date: todayStr(), symbol: data?.symbol, score, verdict: v.label, price: data?.quote?.c },
        ...(state.preBuyRecords || []),
      ],
    });
    toast.success("Verdict saved to your pre-buy log");
  };

  const verdict = verdictFor(score);

  // 52w range bar
  const q = data?.quote;
  const m = data?.metric?.metric || {};
  const range52 = q && m["52WeekHigh"] && m["52WeekLow"]
    ? Math.max(0, Math.min(100, ((q.c - m["52WeekLow"]) / (m["52WeekHigh"] - m["52WeekLow"])) * 100))
    : null;

  const fundamentals = m ? [
    { label: "P/E (TTM)", v: m.peTTM, good: (x) => x > 0 && x < 25, mid: (x) => x < 40, fmt: fmtNum, hint: "<25 ideal, <40 ok, >40 expensive" },
    { label: "Beta", v: m.beta, good: (x) => x < 1.2, mid: (x) => x < 1.8, fmt: (x) => fmtNum(x), hint: "<1.2 stable, >1.8 volatile" },
    { label: "Rev Growth (5Y)", v: m.revenueGrowth5Y, good: (x) => x > 10, mid: (x) => x > 0, fmt: (x) => `${fmtNum(x, 1)}%`, hint: ">10% strong" },
    { label: "Gross Margin", v: m.grossMarginTTM, good: (x) => x > 40, mid: (x) => x > 20, fmt: (x) => `${fmtNum(x, 1)}%`, hint: ">40% high quality" },
    { label: "EPS Growth (5Y)", v: m.epsGrowth5Y, good: (x) => x > 10, mid: (x) => x > 0, fmt: (x) => `${fmtNum(x, 1)}%`, hint: ">10% expanding" },
    { label: "Debt/Equity", v: m["totalDebt/totalEquityAnnual"], good: (x) => x < 0.5, mid: (x) => x < 1.5, fmt: (x) => fmtNum(x, 2), hint: "<0.5 conservative" },
  ] : [];

  return (
    <div data-testid="stock-analyser-page">
      <div className="page-title">Stock Analyser</div>
      <div className="page-subtitle">Live data + a 15-question conviction check.</div>

      <div className="surface" style={{ padding: 18, marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1, position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
            <input className="it-input" style={{ paddingLeft: 32 }} placeholder="Enter ticker (e.g., MSFT, AAPL, NVDA)…" value={symbol} onChange={(e) => setSymbol(e.target.value)} onKeyDown={(e) => e.key === "Enter" && lookup()} data-testid="ticker-input" />
          </div>
          <button className="btn btn-primary" onClick={lookup} disabled={loading} data-testid="lookup-btn">{loading ? "Loading…" : "Analyse"}</button>
        </div>
        {!state.settings?.finnhubKey && (
          <div className="text-muted-2" style={{ fontSize: 11, marginTop: 8 }}>
            <AlertCircle size={11} style={{ display: "inline", marginRight: 4 }} />
            Using shared key. Add your own in Settings for higher rate limits.
          </div>
        )}
      </div>

      {data && (
        <div className="fade-up">
          {/* Profile + quote */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="data-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 14 }}>
              <div>
                <div className="font-heading" style={{ fontSize: 32, fontWeight: 700 }}>{data.profile?.name || data.symbol}</div>
                <div className="text-muted-2" style={{ fontSize: 13 }}>
                  {data.profile?.ticker} · {data.profile?.exchange} · {data.profile?.finnhubIndustry || data.profile?.industry || "—"}
                </div>
                {data.profile?.weburl && <a href={data.profile.weburl} target="_blank" rel="noreferrer" className="text-accent" style={{ fontSize: 11 }}>{data.profile.weburl}</a>}
              </div>
              {data.quote && (
                <div style={{ textAlign: "right" }}>
                  <div className="font-mono tabular" style={{ fontSize: 36, fontWeight: 700, color: livePrice ? "var(--green)" : "var(--text)" }} data-testid="analyser-price">
                    ${fmtNum(livePrice?.p ?? data.quote.c, 2)}
                  </div>
                  <div className="font-mono tabular" style={{ fontSize: 14, color: data.quote.dp >= 0 ? "var(--green)" : "var(--red)" }}>
                    {data.quote.dp >= 0 ? <TrendingUp size={12} style={{ display: "inline" }} /> : <TrendingDown size={12} style={{ display: "inline" }} />} {fmtNum(data.quote.d, 2)} ({fmtPct(data.quote.dp)})
                  </div>
                  <div className="text-muted-2" style={{ fontSize: 11 }}>O {fmtNum(data.quote.o)} · H {fmtNum(data.quote.h)} · L {fmtNum(data.quote.l)}</div>
                  {wsActive && (
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4, fontSize: 10, color: "var(--green)", fontFamily: "var(--font-mono)" }} data-testid="ws-indicator">
                      <Radio size={10} className="alert-pulse" /> LIVE {livePrice?.t ? new Date(livePrice.t).toLocaleTimeString("en-CA", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : ""}
                    </div>
                  )}
                </div>
              )}
            </div>
            {data.profile?.marketCapitalization && (
              <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--muted-2)" }}>
                <div>Market Cap <span className="font-mono" style={{ color: "var(--text)" }}>${fmtNum(data.profile.marketCapitalization / 1000, 1)}B</span></div>
                {data.profile.shareOutstanding && <div>Shares Out <span className="font-mono" style={{ color: "var(--text)" }}>{fmtNum(data.profile.shareOutstanding, 0)}M</span></div>}
                {data.profile.country && <div>HQ <span className="font-mono" style={{ color: "var(--text)" }}>{data.profile.country}</span></div>}
              </div>
            )}
            {range52 != null && (
              <div style={{ marginTop: 14 }}>
                <div className="text-muted-2" style={{ fontSize: 11, marginBottom: 4, display: "flex", justifyContent: "space-between" }}>
                  <span>52W Low ${fmtNum(m["52WeekLow"], 2)}</span>
                  <span>52W High ${fmtNum(m["52WeekHigh"], 2)}</span>
                </div>
                <div className="range-bar"><div className="range-fill" style={{ width: "100%" }} /><div className="range-marker" style={{ left: `${range52}%` }} /></div>
              </div>
            )}
          </div>

          {/* Fundamentals scorecard */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
            <div className="font-heading" style={{ fontSize: 18, marginBottom: 12 }}>Fundamental Scorecard</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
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

          {/* Sentiment + News */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }} className="dash-grid">
            <div className="surface" style={{ padding: 24 }}>
              <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>Sentiment</div>
              {data.sentiment ? (
                <div style={{ fontSize: 13 }}>
                  <Row label="Bullish %" v={fmtPct((data.sentiment.sentiment?.bullishPercent || 0) * 100)} good />
                  <Row label="Bearish %" v={fmtPct((data.sentiment.sentiment?.bearishPercent || 0) * 100)} bad />
                  <Row label="Buzz vs Avg" v={fmtNum(data.sentiment.buzz?.buzz, 2)} />
                  <Row label="Articles in Period" v={fmtNum(data.sentiment.buzz?.articlesInLastWeek, 0)} />
                  <Row label="Sector Avg Bullish" v={fmtPct((data.sentiment.sectorAverageBullishPercent || 0) * 100)} />
                </div>
              ) : <div className="text-muted-2" style={{ fontSize: 12 }}>Sentiment unavailable (US-only).</div>}
            </div>
            <div className="surface" style={{ padding: 24 }}>
              <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>Analyst Recommendations</div>
              {data.recommendation?.length > 0 ? (
                <div style={{ display: "grid", gap: 6 }}>
                  {data.recommendation.slice(0, 3).map((r) => (
                    <div key={r.period} className="elevated" style={{ padding: 10, fontSize: 12 }}>
                      <div className="font-mono" style={{ marginBottom: 4 }}>{r.period}</div>
                      <div style={{ display: "flex", gap: 6 }}>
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
            {data.news?.length > 0 ? (
              <div style={{ display: "grid", gap: 10 }}>
                {data.news.slice(0, 5).map((n) => (
                  <a key={n.id} href={n.url} target="_blank" rel="noreferrer" className="elevated" style={{ padding: 12, textDecoration: "none", color: "inherit", display: "block" }}>
                    <div className="font-mono" style={{ fontSize: 10, color: "var(--muted-2)" }}>{n.source} · {new Date(n.datetime * 1000).toLocaleDateString()}</div>
                    <div className="font-heading" style={{ fontSize: 14, marginTop: 4, fontWeight: 600 }}>{n.headline}</div>
                    <div style={{ fontSize: 12, color: "var(--muted-2)", marginTop: 4, lineHeight: 1.4 }}>{(n.summary || "").slice(0, 200)}…</div>
                  </a>
                ))}
              </div>
            ) : <div className="text-muted-2" style={{ fontSize: 12 }}>No news in last 14 days.</div>}
          </div>

          {/* Questionnaire */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="questionnaire">
            <div className="font-heading" style={{ fontSize: 18, marginBottom: 4 }}>Should I Buy? — 15 Questions</div>
            <div className="text-muted-2" style={{ fontSize: 12, marginBottom: 18 }}>Be ruthlessly honest. The market doesn't care if you lie to yourself.</div>
            {[1, 2, 3].map((part) => (
              <div key={part} style={{ marginBottom: 18 }}>
                <div className="kpi-label" style={{ color: "var(--accent)" }}>
                  Part {part} — {part === 1 ? "Lynch Test (do you understand the business?)" : part === 2 ? "Graham Test (do the numbers make sense?)" : "Mindset Test (is your conviction real?)"}
                </div>
                {QUESTIONS.filter((q) => q.p === part).map((q, i) => {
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
              <div style={{ marginTop: 14, fontSize: 13, lineHeight: 1.6, color: "var(--muted-2)" }}>
                Saved as a pre-buy record. Re-open the Stock Analyser later and the score history will be in your data.
              </div>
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

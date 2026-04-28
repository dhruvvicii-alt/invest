import React, { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { QUOTES, dailyQuote } from "@/data/quotes";
import { LEGENDS } from "@/data/legends";
import { MODELS } from "@/data/mentalModels";
import { TERMS, TIERS } from "@/data/dictionary";
import { Search, BookOpen, Brain, Quote as QuoteIcon, Users } from "lucide-react";

const SUBS = ["Quote of the Day", "The Legends", "Mental Models", "200 Words Dictionary"];

export default function Wisdom() {
  const [tab, setTab] = useState(0);
  return (
    <div data-testid="wisdom-page">
      <div className="page-title">Wisdom Corner</div>
      <div className="page-subtitle">Quotes, legends, models, and a 200-word dictionary.</div>
      <div className="tabs-row">
        {SUBS.map((s, i) => (
          <button key={s} className={i === tab ? "active" : ""} onClick={() => setTab(i)} data-testid={`wisdom-tab-${i}`}>{s}</button>
        ))}
      </div>
      {tab === 0 && <QuoteDay />}
      {tab === 1 && <LegendsList />}
      {tab === 2 && <ModelsList />}
      {tab === 3 && <Dictionary />}
    </div>
  );
}

function QuoteDay() {
  const today = dailyQuote();
  const [browse, setBrowse] = useState(false);
  return (
    <div>
      <div className="surface" style={{ padding: 32, marginBottom: 18, position: "relative" }} data-testid="quote-of-day">
        <QuoteIcon size={32} style={{ color: "var(--accent)", marginBottom: 12 }} />
        <div className="font-heading" style={{ fontSize: 28, lineHeight: 1.3, fontStyle: "italic", marginBottom: 14 }}>"{today.q}"</div>
        <div className="font-mono" style={{ fontSize: 14, color: "var(--muted-2)", marginBottom: 16 }}>— {today.a}</div>
        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
          <div className="kpi-label">Plain English (for Canadian beginners)</div>
          <div style={{ fontSize: 14, lineHeight: 1.6, color: "var(--text)" }}>{today.note}</div>
        </div>
      </div>
      <button className="btn" onClick={() => setBrowse((b) => !b)}>{browse ? "Hide" : "Browse all 60 quotes"}</button>
      {browse && (
        <div style={{ marginTop: 18, display: "grid", gap: 10 }}>
          {QUOTES.map((q, i) => (
            <div key={i} className="surface" style={{ padding: 14 }}>
              <div className="font-heading" style={{ fontSize: 14, fontStyle: "italic" }}>"{q.q}"</div>
              <div className="font-mono" style={{ fontSize: 11, color: "var(--muted-2)", marginTop: 4 }}>— {q.a}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LegendsList() {
  const { state, update } = useData();
  const [open, setOpen] = useState(null);
  const toggle = (id) => update({ legendsRead: { ...(state.legendsRead || {}), [id]: !state.legendsRead?.[id] } });
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {LEGENDS.map((l) => (
          <button key={l.id} className="surface" style={{ padding: 18, textAlign: "left", cursor: "pointer", borderColor: open === l.id ? "var(--accent)" : "var(--border)" }} onClick={() => setOpen(open === l.id ? null : l.id)} data-testid={`legend-${l.id}`}>
            <Users size={16} style={{ color: "var(--accent)", marginBottom: 8 }} />
            <div className="font-heading" style={{ fontSize: 18, fontWeight: 700 }}>{l.name}</div>
            <div className="text-muted-2" style={{ fontSize: 12, marginBottom: 6 }}>{l.title} · {l.born}</div>
            <div style={{ fontSize: 13, color: "var(--muted-2)", lineHeight: 1.5 }}>{l.bio.slice(0, 110)}…</div>
          </button>
        ))}
      </div>
      {open && (() => {
        const l = LEGENDS.find((x) => x.id === open);
        return (
          <div className="surface fade-up" style={{ padding: 28, marginTop: 18 }} data-testid="legend-detail">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <div>
                <div className="font-heading" style={{ fontSize: 32, fontWeight: 700 }}>{l.name}</div>
                <div className="text-muted-2" style={{ fontSize: 13 }}>{l.title} · {l.born}</div>
              </div>
              <label className="mastery">
                <input type="checkbox" checked={!!state.legendsRead?.[l.id]} onChange={() => toggle(l.id)} />
                <span>Studied</span>
              </label>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: "var(--text)", marginBottom: 24 }}>{l.bio}</div>
            <div style={{ marginBottom: 20 }}>
              <div className="kpi-label">Five Golden Rules</div>
              {l.rules.map((r, i) => (
                <div key={i} style={{ marginTop: 8, padding: "8px 12px", background: "var(--elevated)", borderRadius: 4, fontSize: 13, lineHeight: 1.5 }}>
                  <span className="font-mono" style={{ color: "var(--accent)", marginRight: 8 }}>{i + 1}.</span>{r}
                </div>
              ))}
            </div>
            <div style={{ marginBottom: 20 }}>
              <div className="kpi-label">Quotes</div>
              {l.quotes.map((q, i) => <div key={i} className="quote-block" style={{ marginTop: 8 }}>"{q}"</div>)}
            </div>
            <div style={{ marginBottom: 20 }}>
              <div className="kpi-label">Best Book</div>
              <div style={{ fontSize: 13 }}>{l.book}</div>
            </div>
            <div className="elevated" style={{ padding: 16, borderRadius: 8 }}>
              <div className="kpi-label" style={{ color: "var(--accent)" }}>How this applies to YOUR portfolio</div>
              <div style={{ fontSize: 13, lineHeight: 1.6, marginTop: 6 }}>{l.apply}</div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function ModelsList() {
  const { state, update } = useData();
  const [open, setOpen] = useState(null);
  const toggle = (id) => update({ modelsRead: { ...(state.modelsRead || {}), [id]: !state.modelsRead?.[id] } });
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
        {MODELS.map((m) => (
          <button key={m.id} className="surface" style={{ padding: 16, textAlign: "left", cursor: "pointer", borderColor: open === m.id ? "var(--accent)" : "var(--border)" }} onClick={() => setOpen(open === m.id ? null : m.id)} data-testid={`model-${m.id}`}>
            <Brain size={14} style={{ color: "var(--accent)", marginBottom: 8 }} />
            <div className="font-heading" style={{ fontSize: 15, fontWeight: 600 }}>{m.name}</div>
            <div style={{ fontSize: 12, color: "var(--muted-2)", marginTop: 6, lineHeight: 1.4 }}>{m.plain.slice(0, 80)}…</div>
            {state.modelsRead?.[m.id] && <span className="chip green" style={{ marginTop: 8 }}>READ</span>}
          </button>
        ))}
      </div>
      {open && (() => {
        const m = MODELS.find((x) => x.id === open);
        return (
          <div className="surface fade-up" style={{ padding: 24, marginTop: 18 }} data-testid="model-detail">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div className="font-heading" style={{ fontSize: 24, fontWeight: 700 }}>{m.name}</div>
              <label className="mastery">
                <input type="checkbox" checked={!!state.modelsRead?.[m.id]} onChange={() => toggle(m.id)} />
                <span>Mark read</span>
              </label>
            </div>
            <Section label="Plain English" txt={m.plain} />
            <Section label="Engineer Analogy" txt={m.analogy} />
            <Section label="Canadian Example" txt={m.canada} />
            <Section label="Common Trap → Better Move" txt={m.bad} />
          </div>
        );
      })()}
    </div>
  );
}
function Section({ label, txt }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div className="kpi-label">{label}</div>
      <div style={{ fontSize: 13, lineHeight: 1.6, marginTop: 4 }}>{txt}</div>
    </div>
  );
}

function Dictionary() {
  const { state, update } = useData();
  const [q, setQ] = useState("");
  const [tier, setTier] = useState(0); // 0 = all
  const filtered = useMemo(() => {
    return TERMS.filter((t) => {
      if (tier && t.T !== tier) return false;
      if (!q) return true;
      const s = q.toLowerCase();
      return t.t.toLowerCase().includes(s) || t.d.toLowerCase().includes(s);
    });
  }, [q, tier]);
  const toggle = (term) => update({ dictionary: { ...(state.dictionary || {}), [term]: { mastered: !state.dictionary?.[term]?.mastered } } });
  const masteredCount = Object.values(state.dictionary || {}).filter((v) => v?.mastered).length;
  return (
    <div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16 }}>
        <div style={{ flex: 1, position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
          <input className="it-input" style={{ paddingLeft: 32 }} placeholder="Search 200 terms…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="dict-search" />
        </div>
        <select className="it-input" style={{ width: 180 }} value={tier} onChange={(e) => setTier(parseInt(e.target.value))} data-testid="dict-tier">
          <option value={0}>All Tiers</option>
          {TIERS.map((t, i) => <option key={t} value={i + 1}>Tier {i + 1}: {t}</option>)}
        </select>
        <span className="chip gold">{masteredCount} mastered</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 12 }}>
        {filtered.map((t) => (
          <div key={t.t} className="surface" style={{ padding: 16 }} data-testid={`term-${t.t}`}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div className="font-heading" style={{ fontSize: 16, fontWeight: 600 }}>{t.t}</div>
              <span className={`chip ${t.T === 1 ? "green" : t.T === 2 ? "gold" : "red"}`}>{TIERS[t.T - 1]}</span>
            </div>
            <div style={{ fontSize: 13, marginTop: 8, lineHeight: 1.5 }}>{t.d}</div>
            <div style={{ fontSize: 12, marginTop: 8, color: "var(--muted-2)", lineHeight: 1.5 }}><strong>Analogy:</strong> {t.a}</div>
            <div style={{ fontSize: 12, marginTop: 4, color: "var(--muted-2)", lineHeight: 1.5 }}><strong>Example:</strong> {t.e}</div>
            <div style={{ fontSize: 12, marginTop: 4, color: "var(--muted-2)", lineHeight: 1.5 }}><strong>Don't confuse:</strong> {t.x}</div>
            <label className="mastery" style={{ marginTop: 10 }}>
              <input type="checkbox" checked={!!state.dictionary?.[t.t]?.mastered} onChange={() => toggle(t.t)} data-testid={`master-${t.t}`} />
              <span>Mastered</span>
            </label>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <div className="text-muted-2" style={{ padding: 32, textAlign: "center" }}>No terms match your search.</div>}
    </div>
  );
}

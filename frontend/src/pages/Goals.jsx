import React, { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { MILESTONES, ARCHETYPES, ARCHETYPE_QUIZ } from "@/data/milestones";
import { yearsToTarget, fmtMoney, holdingValue } from "@/lib/calculations";
import { Trophy, Target, Plus, X } from "lucide-react";
import { toast } from "sonner";

export default function Goals() {
  const { state, update } = useData();
  const value = (state.holdings || []).reduce((s, h) => s + holdingValue(h), 0) || 0;

  const [monthly, setMonthly] = useState(500);
  const [rate, setRate] = useState(8);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState({ id: "", name: "", target: 10000, deadline: "", current: 0 });
  const [quizMode, setQuizMode] = useState(false);
  const [answers, setAnswers] = useState({});

  const addGoal = () => {
    if (!editing.name) { toast.error("Name required"); return; }
    const list = state.customGoals || [];
    update({ customGoals: [...list, { ...editing, id: `g-${Date.now()}` }] });
    setEditing({ id: "", name: "", target: 10000, deadline: "", current: 0 });
    setOpen(false);
    toast.success("Goal added");
  };

  const removeGoal = (id) => update({ customGoals: (state.customGoals || []).filter((g) => g.id !== id) });

  const submitArchetype = () => {
    const counts = {};
    Object.values(answers).forEach((a) => { counts[a] = (counts[a] || 0) + 1; });
    const winner = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (winner) {
      update({ archetype: winner });
      toast.success(`You are: ${ARCHETYPES.find((a) => a.id === winner)?.name}`);
    }
    setQuizMode(false);
  };

  const archetype = state.archetype ? ARCHETYPES.find((a) => a.id === state.archetype) : null;

  return (
    <div data-testid="goals-page">
      <div className="page-title">Goals & Milestones</div>
      <div className="page-subtitle">From $2K to $1M — and the milestones along the way.</div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="milestones">
        <div className="font-heading" style={{ fontSize: 18, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
          <Trophy size={16} color="var(--accent)" /> Portfolio Milestones
        </div>
        <div style={{ display: "grid", gap: 12 }}>
          {MILESTONES.map((m) => {
            const done = value >= m.value;
            const pct = Math.min(100, (value / m.value) * 100);
            const yrs = done ? 0 : yearsToTarget(value, monthly, rate, m.value);
            return (
              <div key={m.value} className={`elevated ${done ? "" : ""}`} style={{ padding: 16, borderLeft: `3px solid ${done ? "var(--green)" : "var(--border)"}` }} data-testid={`milestone-${m.value}`}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div>
                    <div className="font-heading" style={{ fontSize: 18, fontWeight: 700, color: done ? "var(--green)" : "var(--text)" }}>
                      {m.label} · {m.title} {done && "✓"}
                    </div>
                    <div className="text-muted-2" style={{ fontSize: 11, fontStyle: "italic" }}>"{m.quote}" — {m.who}</div>
                  </div>
                  <div className="font-mono tabular" style={{ fontSize: 13, color: done ? "var(--green)" : "var(--muted-2)" }}>
                    {done ? "Hit" : `~${yrs.toFixed(1)} yrs`}
                  </div>
                </div>
                <div className="progress"><div className="progress-fill" style={{ width: `${pct}%`, background: done ? "var(--green)" : "var(--accent)" }} /></div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
          <div>
            <label className="kpi-label">Monthly contribution</label>
            <input className="it-input" type="number" value={monthly} onChange={(e) => setMonthly(parseFloat(e.target.value) || 0)} />
          </div>
          <div>
            <label className="kpi-label">Annual return %</label>
            <input className="it-input" type="number" value={rate} onChange={(e) => setRate(parseFloat(e.target.value) || 0)} />
          </div>
        </div>
      </div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="custom-goals">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div className="font-heading" style={{ fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Target size={16} color="var(--accent)" /> Custom Goals
          </div>
          <button className="btn btn-primary" onClick={() => setOpen(!open)} data-testid="add-goal"><Plus size={14} /> Add Goal</button>
        </div>
        {open && (
          <div className="elevated" style={{ padding: 14, marginBottom: 14, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
            <input className="it-input" placeholder="Goal name (e.g., DP for condo)" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            <input className="it-input" type="number" placeholder="Target $" value={editing.target} onChange={(e) => setEditing({ ...editing, target: parseFloat(e.target.value) || 0 })} />
            <input className="it-input" type="date" value={editing.deadline} onChange={(e) => setEditing({ ...editing, deadline: e.target.value })} />
            <input className="it-input" type="number" placeholder="Current $" value={editing.current} onChange={(e) => setEditing({ ...editing, current: parseFloat(e.target.value) || 0 })} />
            <button className="btn btn-primary" style={{ gridColumn: "1 / -1" }} onClick={addGoal} data-testid="save-goal">Save Goal</button>
          </div>
        )}
        {(state.customGoals || []).length === 0 ? (
          <div className="text-muted-2" style={{ fontSize: 12, padding: 16 }}>No custom goals yet. Add one — buying a house, a sabbatical, a Tesla.</div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {(state.customGoals || []).map((g) => {
              const pct = Math.min(100, (g.current / g.target) * 100);
              return (
                <div key={g.id} className="elevated" style={{ padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <div>
                      <div className="font-heading" style={{ fontSize: 15, fontWeight: 600 }}>{g.name}</div>
                      <div className="text-muted-2" style={{ fontSize: 11 }}>{fmtMoney(g.current)} / {fmtMoney(g.target)} · by {g.deadline || "—"}</div>
                    </div>
                    <button className="btn btn-ghost" onClick={() => removeGoal(g.id)}><X size={12} /></button>
                  </div>
                  <div className="progress"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="surface" style={{ padding: 24 }} data-testid="archetype-section">
        <div className="font-heading" style={{ fontSize: 18, marginBottom: 12 }}>Investor Archetype</div>
        {archetype && !quizMode ? (
          <div>
            <div className="font-heading" style={{ fontSize: 24, fontWeight: 700, color: "var(--accent)" }}>You are: {archetype.name}</div>
            <div style={{ fontSize: 14, marginTop: 6, color: "var(--muted-2)", fontStyle: "italic" }}>{archetype.desc}</div>
            <div style={{ marginTop: 16 }}>
              <div className="kpi-label">Your matching legends</div>
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                {archetype.legends.map((l) => <span key={l} className="chip gold">{l}</span>)}
              </div>
            </div>
            <button className="btn" onClick={() => { setQuizMode(true); setAnswers({}); }} style={{ marginTop: 16 }} data-testid="retake-quiz">Retake Quiz</button>
          </div>
        ) : !quizMode ? (
          <div>
            <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 12 }}>Take a 5-question quiz to discover your investing style.</p>
            <button className="btn btn-primary" onClick={() => setQuizMode(true)} data-testid="start-quiz">Take Quiz</button>
          </div>
        ) : (
          <div>
            {ARCHETYPE_QUIZ.map((q, qi) => (
              <div key={qi} style={{ marginBottom: 14 }}>
                <div className="font-heading" style={{ fontSize: 15, marginBottom: 8 }}>{qi + 1}. {q.q}</div>
                {q.opts.map((o, i) => (
                  <button key={i} className={`btn ${answers[qi] === o.arch ? "btn-primary" : ""}`} style={{ display: "block", textAlign: "left", marginBottom: 4, width: "100%" }} onClick={() => setAnswers({ ...answers, [qi]: o.arch })}>
                    {o.t}
                  </button>
                ))}
              </div>
            ))}
            <button className="btn btn-primary" disabled={Object.keys(answers).length < ARCHETYPE_QUIZ.length} onClick={submitArchetype} data-testid="submit-archetype">See Results</button>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import KpiCard from "@/components/KpiCard";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { tradeStats, fmtMoney, fmtPct, todayStr } from "@/lib/calculations";
import { downloadCsv } from "@/lib/storage";
import { Plus, Download } from "lucide-react";
import { toast } from "sonner";

const blank = () => ({ id: `t-${Date.now()}`, date: todayStr(), action: "BUY", ticker: "", shares: 0, price: 0, type: "Investment", reason: "", outcome: "", lesson: "" });

export default function TradeJournal() {
  const { state, update } = useData();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const stats = useMemo(() => tradeStats(state.trades || []), [state.trades]);

  const sectorBuy = useMemo(() => {
    const m = {};
    (state.trades || []).filter((t) => t.action === "BUY").forEach((t) => { m[t.ticker] = (m[t.ticker] || 0) + 1; });
    const arr = Object.entries(m).sort((a, b) => b[1] - a[1]);
    return arr[0]?.[0] || "—";
  }, [state.trades]);

  const startNew = () => { setEditing(blank()); setOpen(true); };
  const save = () => {
    if (!editing.ticker) { toast.error("Ticker required"); return; }
    const list = state.trades || [];
    const exists = list.find((t) => t.id === editing.id);
    update({ trades: exists ? list.map((t) => (t.id === editing.id ? editing : t)) : [editing, ...list] });
    setOpen(false);
    toast.success("Trade logged");
  };
  const del = (id) => {
    if (!window.confirm("Delete trade?")) return;
    update({ trades: (state.trades || []).filter((t) => t.id !== id) });
  };

  const exportCsv = () => {
    if (!(state.trades || []).length) { toast.error("No trades to export"); return; }
    downloadCsv(`trades-${todayStr()}.csv`, state.trades);
    toast.success("CSV downloaded");
  };

  return (
    <div data-testid="trade-journal-page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <div className="page-title">Trade Journal</div>
          <div className="page-subtitle">Every trade. Every reason. Every lesson.</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={exportCsv} data-testid="export-trades"><Download size={14} /> Export CSV</button>
          <button className="btn btn-primary" onClick={startNew} data-testid="add-trade-btn"><Plus size={14} /> Log Trade</button>
        </div>
      </div>

      <div className="card-grid" style={{ marginBottom: 24, marginTop: 24 }}>
        <KpiCard label="Total Trades" value={stats.total} sub={`${stats.closed} closed`} testId="kpi-trades" />
        <KpiCard label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} sub={`${stats.wins}W / ${stats.losses}L`} color={stats.winRate >= 50 ? "var(--green)" : "var(--red)"} />
        <KpiCard label="Avg Win" value={fmtPct(stats.avgWin)} color="var(--green)" />
        <KpiCard label="Avg Loss" value={fmtPct(stats.avgLoss)} color="var(--red)" />
      </div>

      <div className="card-grid" style={{ marginBottom: 24 }}>
        <div className="surface" style={{ padding: 18 }}>
          <div className="kpi-label">Best Trade</div>
          <div className="font-mono tabular" style={{ fontSize: 18 }}>{stats.best ? `${stats.best.ticker} · ${fmtPct(parseFloat(stats.best.outcome))}` : "—"}</div>
        </div>
        <div className="surface" style={{ padding: 18 }}>
          <div className="kpi-label">Worst Trade</div>
          <div className="font-mono tabular" style={{ fontSize: 18 }}>{stats.worst ? `${stats.worst.ticker} · ${fmtPct(parseFloat(stats.worst.outcome))}` : "—"}</div>
        </div>
        <div className="surface" style={{ padding: 18 }}>
          <div className="kpi-label">Most Bought</div>
          <div className="font-mono tabular" style={{ fontSize: 18 }}>{sectorBuy}</div>
        </div>
      </div>

      <div className="surface" style={{ padding: 18 }}>
        <div className="font-heading" style={{ fontSize: 16, marginBottom: 12 }}>All Trades</div>
        {(state.trades || []).length === 0 ? (
          <div className="text-muted-2" style={{ padding: 32, textAlign: "center", fontSize: 13 }}>
            No trades logged yet. Each trade you log builds your data set for self-review.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Date", "Action", "Ticker", "Shares", "Price", "Type", "Outcome %", "Reason", "Lesson", ""].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 8px", color: "var(--muted-2)", fontFamily: "var(--font-mono)", fontWeight: 500, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(state.trades || []).map((t) => (
                  <tr key={t.id} style={{ borderBottom: "1px solid var(--border)" }} data-testid={`trade-row-${t.id}`}>
                    <td style={{ padding: 8, fontFamily: "var(--font-mono)" }}>{t.date}</td>
                    <td style={{ padding: 8 }}><span className={`chip ${t.action === "BUY" ? "green" : "red"}`}>{t.action}</span></td>
                    <td style={{ padding: 8, fontFamily: "var(--font-mono)", fontWeight: 600 }}>{t.ticker}</td>
                    <td style={{ padding: 8, fontFamily: "var(--font-mono)" }}>{t.shares}</td>
                    <td style={{ padding: 8, fontFamily: "var(--font-mono)" }}>{fmtMoney(parseFloat(t.price))}</td>
                    <td style={{ padding: 8 }}><span className="chip">{t.type}</span></td>
                    <td style={{ padding: 8, fontFamily: "var(--font-mono)", color: parseFloat(t.outcome) >= 0 ? "var(--green)" : "var(--red)" }}>{t.outcome ? fmtPct(parseFloat(t.outcome)) : "—"}</td>
                    <td style={{ padding: 8, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.reason}</td>
                    <td style={{ padding: 8, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontStyle: "italic", color: "var(--muted-2)" }}>{t.lesson}</td>
                    <td style={{ padding: 8 }}>
                      <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => del(t.id)}>×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl" data-testid="trade-dialog">
          <DialogHeader><DialogTitle>Log Trade</DialogTitle></DialogHeader>
          {editing && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <Field label="Date" type="date" v={editing.date} onChange={(v) => setEditing({ ...editing, date: v })} />
              <Field label="Action" v={editing.action} onChange={(v) => setEditing({ ...editing, action: v })} options={["BUY", "SELL"]} />
              <Field label="Ticker" v={editing.ticker} onChange={(v) => setEditing({ ...editing, ticker: v.toUpperCase() })} />
              <Field label="Shares" type="number" v={editing.shares} onChange={(v) => setEditing({ ...editing, shares: parseFloat(v) || 0 })} />
              <Field label="Price" type="number" v={editing.price} onChange={(v) => setEditing({ ...editing, price: parseFloat(v) || 0 })} />
              <Field label="Type" v={editing.type} onChange={(v) => setEditing({ ...editing, type: v })} options={["Investment", "Swing"]} />
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="kpi-label">Reason for trade</label>
                <textarea className="it-input" rows={2} value={editing.reason} onChange={(e) => setEditing({ ...editing, reason: e.target.value })} />
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <label className="kpi-label">Outcome % (when closed)</label>
                <input className="it-input" type="number" value={editing.outcome} onChange={(e) => setEditing({ ...editing, outcome: e.target.value })} />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="kpi-label">Lesson learned</label>
                <textarea className="it-input" rows={2} value={editing.lesson} onChange={(e) => setEditing({ ...editing, lesson: e.target.value })} />
              </div>
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button className="btn" onClick={() => setOpen(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={save} data-testid="save-trade">Save</button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, v, onChange, type = "text", options }) {
  return (
    <div>
      <label className="kpi-label">{label}</label>
      {options ? (
        <select className="it-input" value={v} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
      ) : (
        <input className="it-input" type={type} value={v ?? ""} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

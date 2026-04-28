import React, { useState } from "react";
import { useData } from "@/context/DataContext";
import HoldingCard from "@/components/HoldingCard";
import ScreenshotImport from "@/components/ScreenshotImport";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, X, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { fmtMoney } from "@/lib/calculations";

const BUCKETS = ["Strong Buy", "Watchlist Up", "Monitor", "Potential Sell"];
const BUCKET_COLORS = { "Strong Buy": "var(--green)", "Watchlist Up": "var(--blue)", "Monitor": "var(--gold)", "Potential Sell": "var(--red)" };

const blankHolding = () => ({
  id: `h-${Date.now()}`, ticker: "", name: "", exchange: "TSX", currency: "CAD", sector: "",
  shares: 0, avgCost: 0, currentPrice: 0, conviction: 3, sleepTest: false, thesis: "",
  category: "Strong Buy", alertHigh: "", alertLow: "",
});

export default function Portfolio() {
  const { state, update } = useData();
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [showWatch, setShowWatch] = useState(false);
  const [editWatch, setEditWatch] = useState(null);
  const [watchOpen, setWatchOpen] = useState(false);
  const [shotOpen, setShotOpen] = useState(false);

  const startNew = () => { setEditing(blankHolding()); setOpen(true); };
  const startEdit = (h) => { setEditing({ ...h }); setOpen(true); };

  const save = () => {
    if (!editing.ticker) { toast.error("Ticker required"); return; }
    const list = state.holdings || [];
    const exists = list.find((h) => h.id === editing.id);
    const next = exists ? list.map((h) => (h.id === editing.id ? editing : h)) : [...list, editing];
    update({ holdings: next });
    setOpen(false);
    toast.success(`${editing.ticker} saved`);
  };

  const remove = (h) => {
    if (!window.confirm(`Delete ${h.ticker}?`)) return;
    update({ holdings: (state.holdings || []).filter((x) => x.id !== h.id) });
    toast.success(`${h.ticker} deleted`);
  };

  const grouped = BUCKETS.reduce((acc, b) => {
    acc[b] = (state.holdings || []).filter((h) => h.category === b);
    return acc;
  }, {});

  // Watchlist
  const blankWatch = () => ({ id: `w-${Date.now()}`, ticker: "", name: "", exchange: "TSX", currency: "CAD", sector: "", thesis: "" });
  const startNewWatch = () => { setEditWatch(blankWatch()); setWatchOpen(true); };
  const saveWatch = () => {
    if (!editWatch.ticker) { toast.error("Ticker required"); return; }
    const list = state.watchlist || [];
    const exists = list.find((w) => w.id === editWatch.id);
    update({ watchlist: exists ? list.map((w) => (w.id === editWatch.id ? editWatch : w)) : [...list, editWatch] });
    setWatchOpen(false);
    toast.success("Watchlist updated");
  };
  const removeWatch = (w) => {
    if (!window.confirm(`Remove ${w.ticker}?`)) return;
    update({ watchlist: (state.watchlist || []).filter((x) => x.id !== w.id) });
  };

  return (
    <div data-testid="portfolio-page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 6 }}>
        <div>
          <div className="page-title">My Portfolio</div>
          <div className="page-subtitle">{(state.holdings || []).length} holdings · {fmtMoney((state.holdings || []).reduce((s, h) => s + (h.shares * h.currentPrice), 0))} total value</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={() => setShotOpen(true)} data-testid="screenshot-import-btn">
            <Sparkles size={14} style={{ display: "inline", marginRight: 6 }} /> Upload Screenshot
          </button>
          <button className="btn btn-primary" onClick={startNew} data-testid="add-holding-btn">
            <Plus size={14} style={{ display: "inline", marginRight: 6 }} /> Add Holding
          </button>
        </div>
      </div>

      <ScreenshotImport open={shotOpen} onOpenChange={setShotOpen} />

      {BUCKETS.map((b) => (
        <div key={b} data-testid={`bucket-${b.replace(/\s+/g, "-").toLowerCase()}`}>
          <div className="bucket-header">
            <div className="bucket-title" style={{ color: BUCKET_COLORS[b] }}>{b}</div>
            <span className="bucket-count">{grouped[b].length}</span>
          </div>
          {grouped[b].length === 0 ? (
            <div className="text-muted-2" style={{ fontSize: 12, padding: "16px 0" }}>No holdings in this bucket.</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
              {grouped[b].map((h) => (
                <HoldingCard key={h.id} h={h} onEdit={startEdit} onDelete={remove} />
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Watchlist */}
      <div style={{ marginTop: 40 }}>
        <div className="bucket-header">
          <div className="bucket-title">Watchlist</div>
          <span className="bucket-count">{(state.watchlist || []).length}</span>
          <button className="btn" style={{ marginLeft: "auto" }} onClick={startNewWatch} data-testid="add-watch-btn">
            <Plus size={12} /> Add to Watchlist
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
          {(state.watchlist || []).map((w) => (
            <div key={w.id} className="surface" style={{ padding: 14 }} data-testid={`watch-${w.ticker}`}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div className="font-heading" style={{ fontSize: 16, fontWeight: 700 }}>{w.ticker}</div>
                <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => removeWatch(w)}><X size={12} /></button>
              </div>
              <div className="text-muted-2" style={{ fontSize: 12 }}>{w.name}</div>
              <div className="font-mono" style={{ fontSize: 10, color: "var(--muted)", marginTop: 4 }}>{w.exchange} · {w.currency} · {w.sector}</div>
              {w.thesis && <div style={{ fontSize: 11, color: "var(--muted-2)", marginTop: 8, fontStyle: "italic" }}>{w.thesis}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Holding edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl" data-testid="holding-dialog">
          <DialogHeader><DialogTitle>{editing?.id?.startsWith("h-") && (state.holdings || []).find((h) => h.id === editing.id) ? "Edit" : "Add"} Holding</DialogTitle></DialogHeader>
          {editing && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Ticker" v={editing.ticker} onChange={(v) => setEditing({ ...editing, ticker: v.toUpperCase() })} testId="f-ticker" />
              <Field label="Name" v={editing.name} onChange={(v) => setEditing({ ...editing, name: v })} testId="f-name" />
              <Field label="Exchange" v={editing.exchange} onChange={(v) => setEditing({ ...editing, exchange: v })} testId="f-exchange" />
              <Field label="Currency (CAD/USD)" v={editing.currency} onChange={(v) => setEditing({ ...editing, currency: v.toUpperCase() })} testId="f-currency" />
              <Field label="Sector" v={editing.sector} onChange={(v) => setEditing({ ...editing, sector: v })} testId="f-sector" />
              <Field label="Category" v={editing.category} onChange={(v) => setEditing({ ...editing, category: v })} options={BUCKETS} testId="f-category" />
              <Field label="Shares" type="number" v={editing.shares} onChange={(v) => setEditing({ ...editing, shares: parseFloat(v) || 0 })} testId="f-shares" />
              <Field label="Avg Cost" type="number" v={editing.avgCost} onChange={(v) => setEditing({ ...editing, avgCost: parseFloat(v) || 0 })} testId="f-avgcost" />
              <Field label="Current Price" type="number" v={editing.currentPrice} onChange={(v) => setEditing({ ...editing, currentPrice: parseFloat(v) || 0 })} testId="f-price" />
              <Field label="Conviction (1-5)" type="number" v={editing.conviction} onChange={(v) => setEditing({ ...editing, conviction: Math.max(1, Math.min(5, parseInt(v) || 1)) })} testId="f-conviction" />
              <Field label="Alert HIGH" type="number" v={editing.alertHigh} onChange={(v) => setEditing({ ...editing, alertHigh: v })} testId="f-alertHigh" />
              <Field label="Alert LOW" type="number" v={editing.alertLow} onChange={(v) => setEditing({ ...editing, alertLow: v })} testId="f-alertLow" />
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="kpi-label">Thesis (1-2 sentences — why you own this)</label>
                <textarea className="it-input" rows={3} value={editing.thesis} onChange={(e) => setEditing({ ...editing, thesis: e.target.value })} data-testid="f-thesis" />
              </div>
              <label className="mastery" style={{ gridColumn: "1 / -1" }}>
                <input type="checkbox" checked={!!editing.sleepTest} onChange={(e) => setEditing({ ...editing, sleepTest: e.target.checked })} data-testid="f-sleeptest" />
                <span>Sleep test passed (would I be calm if it dropped 30% tomorrow?)</span>
              </label>
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button className="btn" onClick={() => setOpen(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={save} data-testid="save-holding">Save</button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Watch dialog */}
      <Dialog open={watchOpen} onOpenChange={setWatchOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add to Watchlist</DialogTitle></DialogHeader>
          {editWatch && (
            <div style={{ display: "grid", gap: 10 }}>
              <Field label="Ticker" v={editWatch.ticker} onChange={(v) => setEditWatch({ ...editWatch, ticker: v.toUpperCase() })} />
              <Field label="Name" v={editWatch.name} onChange={(v) => setEditWatch({ ...editWatch, name: v })} />
              <Field label="Exchange" v={editWatch.exchange} onChange={(v) => setEditWatch({ ...editWatch, exchange: v })} />
              <Field label="Sector" v={editWatch.sector} onChange={(v) => setEditWatch({ ...editWatch, sector: v })} />
              <textarea className="it-input" rows={2} value={editWatch.thesis} placeholder="Thesis" onChange={(e) => setEditWatch({ ...editWatch, thesis: e.target.value })} />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button className="btn" onClick={() => setWatchOpen(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={saveWatch}>Save</button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, v, onChange, type = "text", options, testId }) {
  return (
    <div>
      <label className="kpi-label">{label}</label>
      {options ? (
        <select className="it-input" value={v || ""} onChange={(e) => onChange(e.target.value)} data-testid={testId}>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input className="it-input" type={type} value={v ?? ""} onChange={(e) => onChange(e.target.value)} data-testid={testId} />
      )}
    </div>
  );
}

import React, { useState, useRef } from "react";
import axios from "axios";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useData } from "@/context/DataContext";
import { Upload, Image as ImageIcon, Check, X, Sparkles } from "lucide-react";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ScreenshotImport({ open, onOpenChange }) {
  const { state, update } = useData();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState([]);
  const [selected, setSelected] = useState({});
  const inputRef = useRef(null);

  const reset = () => {
    setFile(null); setPreview(null); setParsed([]); setSelected({});
  };

  const onFile = (f) => {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/i.test(f.type)) {
      toast.error("Please upload PNG, JPG, or WebP");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      toast.error("Image too large (max 8MB)");
      return;
    }
    setFile(f);
    setParsed([]);
    setSelected({});
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  };

  const parse = async () => {
    if (!file) return;
    setParsing(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const r = await axios.post(`${API}/parse-portfolio`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
      const list = r.data?.holdings || [];
      if (list.length === 0) {
        toast.error("No holdings detected. Try a clearer screenshot.");
      } else {
        toast.success(`Found ${list.length} holdings`);
      }
      setParsed(list);
      const sel = {};
      list.forEach((_, i) => (sel[i] = true));
      setSelected(sel);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Parse failed");
    } finally {
      setParsing(false);
    }
  };

  const importSelected = (mode) => {
    // mode: 'replace' or 'append'
    const picks = parsed.filter((_, i) => selected[i]);
    if (picks.length === 0) { toast.error("Pick at least one row"); return; }
    const newOnes = picks.map((p, i) => ({
      id: `h-${Date.now()}-${i}-${p.ticker}`,
      ticker: (p.ticker || "").toUpperCase(),
      name: p.name || "",
      exchange: p.exchange || "",
      currency: (p.currency || "CAD").toUpperCase(),
      sector: p.sector || "",
      shares: p.shares ?? 0,
      avgCost: p.avgCost ?? 0,
      currentPrice: p.currentPrice ?? p.avgCost ?? 0,
      conviction: 3,
      sleepTest: false,
      thesis: "",
      category: "Monitor",
      alertHigh: "",
      alertLow: "",
    }));
    if (mode === "replace") {
      if (!window.confirm(`Replace all ${(state.holdings || []).length} existing holdings with ${newOnes.length} from screenshot?`)) return;
      update({ holdings: newOnes });
    } else {
      // Append, dedupe by ticker (existing wins)
      const existing = new Set((state.holdings || []).map((h) => h.ticker.toUpperCase()));
      const adds = newOnes.filter((h) => !existing.has(h.ticker));
      if (adds.length === 0) { toast.message("All tickers already in your portfolio"); return; }
      update({ holdings: [...(state.holdings || []), ...adds] });
    }
    toast.success(`${mode === "replace" ? "Replaced" : "Added"} ${picks.length} holdings`);
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-3xl" data-testid="screenshot-dialog">
        <DialogHeader>
          <DialogTitle style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sparkles size={16} color="var(--accent)" /> Import from Screenshot
          </DialogTitle>
        </DialogHeader>

        {!parsed.length && (
          <div>
            <p className="text-muted-2" style={{ fontSize: 12, marginBottom: 14 }}>
              Drop a Wealthsimple, Questrade, or any brokerage screenshot. Claude vision will extract every holding (ticker, shares, avg cost, current price, currency).
            </p>

            {!preview ? (
              <button
                className="surface"
                style={{ width: "100%", padding: 32, borderStyle: "dashed", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}
                onClick={() => inputRef.current?.click()}
                data-testid="screenshot-dropzone"
              >
                <Upload size={28} color="var(--accent)" />
                <div className="font-heading" style={{ fontSize: 16 }}>Click to select an image</div>
                <div className="text-muted-2" style={{ fontSize: 11 }}>PNG / JPG / WebP — max 8MB</div>
              </button>
            ) : (
              <div className="elevated" style={{ padding: 12 }}>
                <img src={preview} alt="preview" style={{ maxWidth: "100%", maxHeight: 300, borderRadius: 6, display: "block", margin: "0 auto" }} />
                <div className="text-muted-2" style={{ fontSize: 11, marginTop: 8, textAlign: "center" }}>
                  {file?.name} · {(file?.size / 1024).toFixed(0)} KB
                </div>
              </div>
            )}
            <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => onFile(e.target.files?.[0])} data-testid="screenshot-file-input" />

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 }}>
              <button className="btn btn-ghost" onClick={reset}>Reset</button>
              <button className="btn btn-primary" disabled={!file || parsing} onClick={parse} data-testid="parse-screenshot">
                {parsing ? "Parsing with Claude vision…" : "Extract Holdings"}
              </button>
            </div>
          </div>
        )}

        {parsed.length > 0 && (
          <div data-testid="parsed-results">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div className="font-heading" style={{ fontSize: 16 }}>Detected {parsed.length} holdings</div>
              <button className="btn btn-ghost" onClick={() => { setParsed([]); setSelected({}); }}>← Try another</button>
            </div>
            <div style={{ maxHeight: 360, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 6 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead style={{ position: "sticky", top: 0, background: "var(--elevated)" }}>
                  <tr>
                    {["✓", "Ticker", "Name", "Shares", "Avg Cost", "Current", "Currency", "Exchange"].map((h) => (
                      <th key={h} style={{ padding: 8, textAlign: "left", color: "var(--muted-2)", fontFamily: "var(--font-mono)", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsed.map((p, i) => {
                    const upd = (k, v) => { const c = [...parsed]; c[i] = { ...c[i], [k]: v }; setParsed(c); };
                    const numUpd = (k, v) => upd(k, v === "" ? null : parseFloat(v));
                    return (
                      <tr key={i} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: 6 }}>
                          <input type="checkbox" checked={!!selected[i]} onChange={(e) => setSelected({ ...selected, [i]: e.target.checked })} data-testid={`row-check-${i}`} />
                        </td>
                        <td style={{ padding: 6 }}><input className="it-input" style={{ padding: 4, fontSize: 12 }} value={p.ticker || ""} onChange={(e) => upd("ticker", e.target.value.toUpperCase())} data-testid={`row-ticker-${i}`} /></td>
                        <td style={{ padding: 6 }}><input className="it-input" style={{ padding: 4, fontSize: 12 }} value={p.name || ""} onChange={(e) => upd("name", e.target.value)} /></td>
                        <td style={{ padding: 6, width: 90 }}><input className="it-input" type="number" style={{ padding: 4, fontSize: 12 }} value={p.shares ?? ""} onChange={(e) => numUpd("shares", e.target.value)} /></td>
                        <td style={{ padding: 6, width: 100 }}><input className="it-input" type="number" style={{ padding: 4, fontSize: 12 }} value={p.avgCost ?? ""} onChange={(e) => numUpd("avgCost", e.target.value)} data-testid={`row-avgcost-${i}`} /></td>
                        <td style={{ padding: 6, width: 100 }}><input className="it-input" type="number" style={{ padding: 4, fontSize: 12 }} value={p.currentPrice ?? ""} onChange={(e) => numUpd("currentPrice", e.target.value)} /></td>
                        <td style={{ padding: 6, width: 80 }}>
                          <select className="it-input" style={{ padding: 4, fontSize: 12 }} value={p.currency || "CAD"} onChange={(e) => upd("currency", e.target.value)}>
                            <option>CAD</option><option>USD</option>
                          </select>
                        </td>
                        <td style={{ padding: 6 }}><input className="it-input" style={{ padding: 4, fontSize: 12 }} value={p.exchange || ""} onChange={(e) => upd("exchange", e.target.value)} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="text-muted-2" style={{ fontSize: 11, marginTop: 10 }}>
              Edit any cell before importing. Avg cost and shares are usually accurate; sometimes Claude swaps avg/current — verify them.
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <button className="btn" onClick={() => onOpenChange(false)}>Cancel</button>
              <button className="btn" onClick={() => importSelected("append")} data-testid="import-append">
                <Check size={12} /> Add Selected to Portfolio
              </button>
              <button className="btn btn-primary" onClick={() => importSelected("replace")} data-testid="import-replace">
                Replace All Holdings
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

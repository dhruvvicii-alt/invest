import React, { useState, useRef } from "react";
import axios from "axios";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useData } from "@/context/DataContext";
import { Upload, Check, X, Sparkles, Plus } from "lucide-react";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ScreenshotImport({ open, onOpenChange }) {
  const { state, update } = useData();
  const [files, setFiles] = useState([]);     // [{file, preview}]
  const [parsing, setParsing] = useState(false);
  const [progress, setProgress] = useState({ i: 0, n: 0 });
  const [parsed, setParsed] = useState([]);   // merged unique by ticker
  const [selected, setSelected] = useState({});
  const inputRef = useRef(null);

  const reset = () => {
    setFiles([]); setParsed([]); setSelected({}); setProgress({ i: 0, n: 0 });
  };

  const onPickFiles = (filesList) => {
    const arr = Array.from(filesList || []).filter((f) => /^image\/(png|jpe?g|webp)$/i.test(f.type) && f.size <= 8 * 1024 * 1024);
    if (arr.length === 0) { toast.error("PNG/JPG/WebP only, max 8MB each"); return; }
    const next = [...files];
    arr.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        next.push({ file: f, preview: e.target.result });
        setFiles([...next]);
      };
      reader.readAsDataURL(f);
    });
  };

  const removeFile = (idx) => setFiles(files.filter((_, i) => i !== idx));

  const parseAll = async () => {
    if (files.length === 0) return;
    setParsing(true);
    setProgress({ i: 0, n: files.length });
    const allHoldings = [];
    try {
      for (let i = 0; i < files.length; i++) {
        setProgress({ i: i + 1, n: files.length });
        const form = new FormData();
        form.append("file", files[i].file);
        try {
          const r = await axios.post(`${API}/parse-portfolio`, form, {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 60000,
          });
          const list = r.data?.holdings || [];
          allHoldings.push(...list);
        } catch (e) {
          toast.error(`Page ${i + 1} failed: ${e.response?.data?.detail || e.message}`);
        }
      }
      // Dedupe by ticker (later wins)
      const map = new Map();
      allHoldings.forEach((h) => {
        if (!h.ticker) return;
        map.set(h.ticker.toUpperCase(), { ...h, ticker: h.ticker.toUpperCase() });
      });
      const unique = Array.from(map.values());
      if (unique.length === 0) {
        toast.error("No holdings detected. Try clearer screenshots.");
      } else {
        toast.success(`Found ${unique.length} unique holdings across ${files.length} screenshot${files.length > 1 ? "s" : ""}`);
      }
      setParsed(unique);
      const sel = {};
      unique.forEach((_, i) => (sel[i] = true));
      setSelected(sel);
    } finally {
      setParsing(false);
    }
  };

  const importSelected = (mode) => {
    const picks = parsed.filter((_, i) => selected[i]);
    if (picks.length === 0) { toast.error("Select at least one row"); return; }
    const newOnes = picks.map((p, i) => ({
      id: `h-${Date.now()}-${i}-${p.ticker}`,
      ticker: p.ticker.toUpperCase(),
      name: p.name || "",
      exchange: p.exchange || "",
      currency: (p.currency || "CAD").toUpperCase(),
      sector: p.sector || "",
      shares: p.shares ?? 0,
      avgCost: p.avgCost ?? 0,
      currentPrice: p.currentPrice ?? p.avgCost ?? 0,
      conviction: 3, sleepTest: false, thesis: "", category: "Monitor",
      alertHigh: "", alertLow: "",
    }));
    if (mode === "replace") {
      const cur = (state.holdings || []).length;
      if (!window.confirm(`Replace your ${cur} existing holdings with ${newOnes.length} from screenshot${files.length > 1 ? "s" : ""}? This is a refresh, not an add.`)) return;
      update({ holdings: newOnes });
      toast.success(`Portfolio refreshed — ${newOnes.length} holdings`);
    } else {
      const existing = new Set((state.holdings || []).map((h) => h.ticker.toUpperCase()));
      const adds = newOnes.filter((h) => !existing.has(h.ticker));
      if (adds.length === 0) { toast.message("All tickers already in your portfolio"); return; }
      update({ holdings: [...(state.holdings || []), ...adds] });
      toast.success(`Added ${adds.length} new holdings`);
    }
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-3xl" data-testid="screenshot-dialog">
        <DialogHeader>
          <DialogTitle style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sparkles size={16} color="var(--accent)" /> Refresh Portfolio from Screenshot{files.length > 1 ? "s" : ""}
          </DialogTitle>
        </DialogHeader>

        {!parsed.length && (
          <div>
            <p className="text-muted-2" style={{ fontSize: 12, marginBottom: 14 }}>
              Drop one or more brokerage screenshots (Wealthsimple, Questrade, IBKR…). Multi-page portfolios? Upload all pages — we merge them. Claude vision extracts every holding.
            </p>

            {files.length === 0 ? (
              <button
                className="surface"
                style={{ width: "100%", padding: 32, borderStyle: "dashed", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}
                onClick={() => inputRef.current?.click()}
                data-testid="screenshot-dropzone"
              >
                <Upload size={28} color="var(--accent)" />
                <div className="font-heading" style={{ fontSize: 16 }}>Click to select images</div>
                <div className="text-muted-2" style={{ fontSize: 11 }}>PNG / JPG / WebP — multi-select supported · max 8MB each</div>
              </button>
            ) : (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
                  {files.map((f, i) => (
                    <div key={i} className="elevated" style={{ padding: 8, position: "relative" }}>
                      <img src={f.preview} alt={`page ${i + 1}`} style={{ width: "100%", borderRadius: 4, display: "block" }} />
                      <button className="btn btn-ghost" style={{ position: "absolute", top: 4, right: 4, padding: 4 }} onClick={() => removeFile(i)} data-testid={`remove-file-${i}`}>
                        <X size={12} />
                      </button>
                      <div className="text-muted-2" style={{ fontSize: 10, marginTop: 4, fontFamily: "var(--font-mono)" }}>Page {i + 1}</div>
                    </div>
                  ))}
                  <button className="surface" style={{ borderStyle: "dashed", padding: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => inputRef.current?.click()} data-testid="add-more-files">
                    <Plus size={20} color="var(--accent)" />
                  </button>
                </div>
              </div>
            )}
            <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => onPickFiles(e.target.files)} data-testid="screenshot-file-input" />

            {parsing && (
              <div style={{ marginTop: 14 }}>
                <div className="text-muted-2" style={{ fontSize: 12, marginBottom: 4 }}>
                  Parsing page {progress.i} of {progress.n} with Claude vision…
                </div>
                <div className="progress"><div className="progress-fill" style={{ width: `${(progress.i / progress.n) * 100}%` }} /></div>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 }}>
              <button className="btn btn-ghost" onClick={reset}>Reset</button>
              <button className="btn btn-primary" disabled={files.length === 0 || parsing} onClick={parseAll} data-testid="parse-screenshot">
                {parsing ? "Parsing…" : `Extract Holdings${files.length > 1 ? ` from ${files.length} pages` : ""}`}
              </button>
            </div>
          </div>
        )}

        {parsed.length > 0 && (
          <div data-testid="parsed-results">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div className="font-heading" style={{ fontSize: 16 }}>Detected {parsed.length} unique holdings</div>
              <button className="btn btn-ghost" onClick={() => { setParsed([]); setSelected({}); }}>← Try again</button>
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
                        <td style={{ padding: 6 }}><input type="checkbox" checked={!!selected[i]} onChange={(e) => setSelected({ ...selected, [i]: e.target.checked })} data-testid={`row-check-${i}`} /></td>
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
              Edit any cell before importing. <strong style={{ color: "var(--accent)" }}>Replace</strong> = refresh your whole portfolio. <strong>Add</strong> = append new tickers only (existing untouched).
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <button className="btn" onClick={() => onOpenChange(false)}>Cancel</button>
              <button className="btn" onClick={() => importSelected("append")} data-testid="import-append">
                <Check size={12} /> Add Without Replacing
              </button>
              <button className="btn btn-primary" onClick={() => importSelected("replace")} data-testid="import-replace">
                Refresh Portfolio (Replace All)
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

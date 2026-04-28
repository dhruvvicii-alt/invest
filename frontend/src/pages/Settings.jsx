import React, { useState, useRef } from "react";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { downloadJson, downloadCsv } from "@/lib/storage";
import { todayStr } from "@/lib/calculations";
import { Eye, EyeOff, Upload, Download, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";

export default function Settings() {
  const { state, update, replaceAll, resetAll } = useData();
  const { theme, setTheme, themes } = useTheme();
  const [showKey, setShowKey] = useState(false);
  const [keyInput, setKeyInput] = useState(state.settings?.finnhubKey || "");
  const [fxInput, setFxInput] = useState(state.settings?.fxRate || 1.36);
  const [accountSize, setAccountSize] = useState(state.settings?.accountSize || 1784);
  const [tfsaRoom, setTfsaRoom] = useState(state.tfsaRoom || 51637);
  const [tfsaContrib, setTfsaContrib] = useState(state.tfsaContributed || 1784);
  const fileInput = useRef(null);
  const csvInput = useRef(null);

  const saveSettings = () => {
    update({
      settings: { ...state.settings, finnhubKey: keyInput.trim(), fxRate: parseFloat(fxInput) || 1.36, accountSize: parseFloat(accountSize) || 0 },
      tfsaRoom: parseFloat(tfsaRoom) || 0,
      tfsaContributed: parseFloat(tfsaContrib) || 0,
    });
    toast.success("Settings saved");
  };

  const exportJson = () => {
    downloadJson(`investment-terminal-backup-${todayStr()}.json`, state);
    toast.success("Backup downloaded");
  };
  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target.result);
        if (!window.confirm("This will replace ALL current data. Continue?")) return;
        replaceAll(json);
        toast.success("Backup restored");
      } catch (err) {
        toast.error("Invalid backup file");
      }
    };
    reader.readAsText(file);
  };

  const exportPortfolioCsv = () => {
    const rows = (state.holdings || []).map((h) => ({
      Ticker: h.ticker, Name: h.name, Exchange: h.exchange, Currency: h.currency,
      Sector: h.sector, Shares: h.shares, AvgCost: h.avgCost, CurrentPrice: h.currentPrice,
      Category: h.category, Conviction: h.conviction, Thesis: h.thesis,
    }));
    if (!rows.length) { toast.error("No holdings to export"); return; }
    downloadCsv(`portfolio-${todayStr()}.csv`, rows);
    toast.success("Portfolio CSV exported");
  };

  const importPortfolioCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target.result;
        const lines = text.trim().split("\n");
        const headers = lines[0].split(",").map((h) => h.trim());
        const idx = (n) => headers.findIndex((h) => h.toLowerCase() === n.toLowerCase());
        const tIdx = idx("Ticker"), nIdx = idx("Name"), shIdx = idx("Shares"), acIdx = idx("AvgCost"), cpIdx = idx("CurrentPrice"), catIdx = idx("Category");
        if (tIdx < 0 || shIdx < 0) { toast.error("CSV must include at least Ticker, Shares"); return; }
        const newHoldings = lines.slice(1).filter((l) => l.trim()).map((line) => {
          const cols = line.split(",");
          return {
            id: `h-${Date.now()}-${cols[tIdx]}`,
            ticker: (cols[tIdx] || "").trim().toUpperCase(),
            name: (cols[nIdx] || "").trim(),
            exchange: "TSX", currency: "CAD", sector: "",
            shares: parseFloat(cols[shIdx]) || 0,
            avgCost: parseFloat(cols[acIdx]) || 0,
            currentPrice: parseFloat(cols[cpIdx]) || 0,
            conviction: 3, sleepTest: false, thesis: "",
            category: cols[catIdx]?.trim() || "Monitor",
            alertHigh: "", alertLow: "",
          };
        });
        if (!window.confirm(`Replace all ${(state.holdings || []).length} holdings with ${newHoldings.length} from CSV?`)) return;
        update({ holdings: newHoldings });
        toast.success(`Imported ${newHoldings.length} holdings`);
      } catch (err) { toast.error("CSV parse failed: " + err.message); }
    };
    reader.readAsText(file);
  };

  return (
    <div data-testid="settings-page">
      <div className="page-title">Settings</div>
      <div className="page-subtitle">Configure your terminal.</div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12 }}>Theme</h3>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {themes.map((t) => (
            <button key={t} className={`btn ${theme === t ? "btn-primary" : ""}`} onClick={() => setTheme(t)} data-testid={`theme-btn-${t}`}>
              {t === "dark-mesh" ? "Dark Mesh" : t === "claude-warm" ? "Claude Warm" : "Perplexity Light"}
            </button>
          ))}
        </div>
      </div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12 }}>Finnhub API Key</h3>
        <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 12 }}>
          Used by the Stock Analyser. Get a free key at <a href="https://finnhub.io/register" target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>finnhub.io</a>. Stored in localStorage; never sent to anyone but Finnhub.
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="it-input"
            type={showKey ? "text" : "password"}
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Paste your Finnhub key (or leave empty to use the shared default)"
            data-testid="finnhub-key-input"
          />
          <button className="btn" onClick={() => setShowKey((s) => !s)} aria-label="toggle visibility">
            {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>
      </div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12 }}>Account Settings</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          <div>
            <label className="kpi-label">USD/CAD FX Rate</label>
            <input className="it-input" type="number" step="0.01" value={fxInput} onChange={(e) => setFxInput(e.target.value)} data-testid="fx-rate-input" />
          </div>
          <div>
            <label className="kpi-label">Account Size (for sizing math)</label>
            <input className="it-input" type="number" value={accountSize} onChange={(e) => setAccountSize(e.target.value)} data-testid="account-size-input" />
          </div>
          <div>
            <label className="kpi-label">TFSA Room ($)</label>
            <input className="it-input" type="number" value={tfsaRoom} onChange={(e) => setTfsaRoom(e.target.value)} data-testid="tfsa-room-input" />
          </div>
          <div>
            <label className="kpi-label">TFSA Contributed ($)</label>
            <input className="it-input" type="number" value={tfsaContrib} onChange={(e) => setTfsaContrib(e.target.value)} data-testid="tfsa-contrib-input" />
          </div>
        </div>
        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={saveSettings} data-testid="save-settings"><Save size={14} /> Save Settings</button>
      </div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12 }}>Backup & Import</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button className="btn" onClick={exportJson} data-testid="export-json"><Download size={14} /> Download Full JSON Backup</button>
          <button className="btn" onClick={() => fileInput.current?.click()} data-testid="import-json"><Upload size={14} /> Restore from JSON</button>
          <input ref={fileInput} type="file" accept=".json" hidden onChange={importJson} />
          <button className="btn" onClick={exportPortfolioCsv} data-testid="export-portfolio-csv"><Download size={14} /> Export Portfolio CSV</button>
          <button className="btn" onClick={() => csvInput.current?.click()} data-testid="import-portfolio-csv"><Upload size={14} /> Bulk Import CSV</button>
          <input ref={csvInput} type="file" accept=".csv" hidden onChange={importPortfolioCsv} />
        </div>
        <p className="text-muted-2" style={{ fontSize: 11, marginTop: 10 }}>
          CSV columns expected: Ticker, Name, Shares, AvgCost, CurrentPrice, Category.
        </p>
      </div>

      <div className="surface" style={{ padding: 24, borderColor: "var(--red)" }}>
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12, color: "var(--red)" }}>Danger Zone</h3>
        <button className="btn btn-danger" onClick={() => { if (window.confirm("Reset ALL data including holdings, journal, trades, academy progress? This cannot be undone.")) { resetAll(); toast.success("Reset to seed defaults"); } }} data-testid="reset-all">
          <RotateCcw size={14} /> Reset Everything to Seed
        </button>
      </div>
    </div>
  );
}

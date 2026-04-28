import React, { useState, useRef } from "react";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { downloadJson, downloadCsv } from "@/lib/storage";
import { todayStr } from "@/lib/calculations";
import { sha256Hex } from "@/lib/crypto";
import { requestPermission, notify, notificationsSupported } from "@/lib/notifications";
import { Eye, EyeOff, Upload, Download, RotateCcw, Save, Camera, Lock, LogIn, LogOut, X, Bell, Activity } from "lucide-react";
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
  const photoInput = useRef(null);
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [idleMins, setIdleMins] = useState(state.lock?.idleMinutes || 15);

  const setPasscode = async () => {
    if (!/^\d{4}$/.test(pin1)) { toast.error("Passcode must be 4 digits"); return; }
    if (pin1 !== pin2) { toast.error("Codes don't match"); return; }
    const hash = await sha256Hex(pin1);
    update({ lock: { ...(state.lock || {}), enabled: true, passcodeHash: hash, idleMinutes: parseInt(idleMins) || 15 } });
    setPin1(""); setPin2("");
    toast.success("Passcode set — you'll be asked for it next reload");
  };

  const removePasscode = () => {
    if (!window.confirm("Remove passcode lock? The app will open without one.")) return;
    update({ lock: { enabled: false, passcodeHash: null, idleMinutes: 15 } });
    toast.success("Passcode removed");
  };

  const updateIdle = () => {
    update({ lock: { ...(state.lock || {}), idleMinutes: parseInt(idleMins) || 15 } });
    toast.success("Idle timeout updated");
  };

  const uploadPhoto = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1024 * 1024) { toast.error("Photo must be < 1MB"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      update({ profile: { ...(state.profile || {}), photo: ev.target.result, googleLinked: false } });
      toast.success("Profile photo updated");
    };
    reader.readAsDataURL(f);
  };

  const removePhoto = () => {
    update({ profile: { ...(state.profile || {}), photo: null, googleLinked: false, email: null } });
    toast.success("Photo removed");
  };

  const startGoogleSignIn = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/settings";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const enableNotifications = async () => {
    if (!notificationsSupported()) { toast.error("Browser doesn't support notifications"); return; }
    const perm = await requestPermission();
    if (perm === "granted") {
      update({ settings: { ...state.settings, notificationsEnabled: true } });
      await notify("Notifications enabled", { body: "You'll be alerted when prices cross your HIGH/LOW thresholds." });
      toast.success("Notifications enabled");
    } else {
      toast.error("Notification permission denied — change in browser settings");
    }
  };

  const toggleAutoRefresh = (val) => {
    update({ settings: { ...state.settings, autoRefreshEnabled: val } });
    toast.success(val ? "Auto-refresh ON" : "Auto-refresh OFF");
  };

  const setRefreshMins = (v) => {
    update({ settings: { ...state.settings, autoRefreshMinutes: parseInt(v) || 5 } });
  };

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

      <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="profile-section">
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12 }}>Profile & Lock Screen</h3>
        <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ position: "relative" }}>
            <div className="lock-avatar" style={{ width: 80, height: 80, boxShadow: "none" }}>
              {state.profile?.photo ? (
                <img src={state.profile.photo} alt="profile" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
              ) : (
                <div className="font-heading" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent)" }}>
                  {(state.profile?.name || "D").charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div className="kpi-label">Name</div>
            <input className="it-input" value={state.profile?.name || ""} onChange={(e) => update({ profile: { ...(state.profile || {}), name: e.target.value } })} data-testid="profile-name" />
            {state.profile?.email && (
              <div className="text-muted-2" style={{ fontSize: 11, marginTop: 6 }}>
                Linked via Google: {state.profile.email}
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
          <button className="btn" onClick={() => photoInput.current?.click()} data-testid="upload-photo">
            <Camera size={14} /> Upload Photo
          </button>
          <input ref={photoInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={uploadPhoto} />
          {state.profile?.photo && (
            <button className="btn btn-ghost" onClick={removePhoto}><X size={14} /> Remove Photo</button>
          )}
          {state.profile?.googleLinked ? (
            <button className="btn btn-ghost" onClick={() => update({ profile: { ...(state.profile || {}), googleLinked: false, email: null } })} data-testid="disconnect-google">
              <LogOut size={14} /> Disconnect Google
            </button>
          ) : (
            <button className="btn" onClick={startGoogleSignIn} data-testid="connect-google">
              <LogIn size={14} /> Sign in with Google
            </button>
          )}
        </div>
      </div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="passcode-section">
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
          <Lock size={16} /> Passcode Lock
        </h3>
        {state.lock?.passcodeHash ? (
          <div>
            <div className="alert-banner-good" style={{ marginBottom: 14 }}>
              Lock is active. App locks on every reload + after {state.lock.idleMinutes || 15} min of inactivity.
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 10, alignItems: "end" }}>
              <div>
                <label className="kpi-label">Idle lock (minutes)</label>
                <input className="it-input" type="number" min="1" max="240" value={idleMins} onChange={(e) => setIdleMins(e.target.value)} data-testid="idle-mins" />
              </div>
              <button className="btn" onClick={updateIdle}>Update</button>
              <button className="btn btn-danger" onClick={removePasscode} data-testid="remove-passcode">Remove Passcode</button>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 12 }}>Set a 4-digit passcode. App will lock on every reload + idle timeout.</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 10, alignItems: "end" }}>
              <div>
                <label className="kpi-label">New 4-digit code</label>
                <input className="it-input" type="password" maxLength={4} value={pin1} onChange={(e) => setPin1(e.target.value.replace(/\D/g, ""))} data-testid="new-pin" />
              </div>
              <div>
                <label className="kpi-label">Confirm</label>
                <input className="it-input" type="password" maxLength={4} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} data-testid="confirm-pin" />
              </div>
              <div>
                <label className="kpi-label">Idle (min)</label>
                <input className="it-input" type="number" min="1" value={idleMins} onChange={(e) => setIdleMins(e.target.value)} />
              </div>
              <button className="btn btn-primary" onClick={setPasscode} data-testid="set-passcode">Set Passcode</button>
            </div>
          </div>
        )}
      </div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="live-section">
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
          <Activity size={16} /> Live Data & Auto-Refresh
        </h3>
        <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 14 }}>
          When ON: app refreshes every holding's price + recomputes Quant Sentiment Score (P/E, margins, debt, beta, growth, 52w position) on a timer. Free Finnhub allows ~30 calls/min so 5+ min intervals are safe.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 10, alignItems: "end" }}>
          <div>
            <label className="kpi-label">Refresh interval (minutes)</label>
            <input className="it-input" type="number" min="1" max="60" value={state.settings?.autoRefreshMinutes || 5} onChange={(e) => setRefreshMins(e.target.value)} data-testid="auto-refresh-mins" />
          </div>
          <div>
            <label className="kpi-label">Status</label>
            <span className={`chip ${state.settings?.autoRefreshEnabled !== false ? "green" : "red"}`}>
              {state.settings?.autoRefreshEnabled !== false ? "ON" : "OFF"}
            </span>
          </div>
          <button className={`btn ${state.settings?.autoRefreshEnabled === false ? "btn-primary" : "btn-danger"}`} onClick={() => toggleAutoRefresh(state.settings?.autoRefreshEnabled === false)} data-testid="toggle-auto-refresh">
            {state.settings?.autoRefreshEnabled === false ? "Turn ON" : "Turn OFF"}
          </button>
        </div>
      </div>

      <div className="surface" style={{ padding: 24, marginBottom: 18 }} data-testid="notifications-section">
        <h3 className="font-heading" style={{ fontSize: 18, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
          <Bell size={16} /> Web Push Notifications
        </h3>
        <p className="text-muted-2" style={{ fontSize: 13, marginBottom: 14 }}>
          Get a buzz when a holding crosses your HIGH/LOW alert thresholds — even when this tab is in the background. On Pixel 9 Pro: install the app to home screen first for system-level alerts.
        </p>
        {!notificationsSupported() ? (
          <div className="alert-banner">Your browser doesn't support notifications.</div>
        ) : Notification.permission === "granted" ? (
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <span className="chip green">PERMITTED</span>
            <button className={`btn ${state.settings?.notificationsEnabled === false ? "btn-primary" : "btn-danger"}`} onClick={() => update({ settings: { ...state.settings, notificationsEnabled: state.settings?.notificationsEnabled === false } })} data-testid="toggle-notifs">
              {state.settings?.notificationsEnabled === false ? "Enable" : "Disable"} alerts
            </button>
            <button className="btn btn-ghost" onClick={() => notify("Test notification", { body: "If you see this, you're set." })} data-testid="test-notif">Send test</button>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={enableNotifications} data-testid="enable-notifs">
            <Bell size={14} style={{ display: "inline", marginRight: 6 }} /> Enable Browser Notifications
          </button>
        )}
      </div>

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

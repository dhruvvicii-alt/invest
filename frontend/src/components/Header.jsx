import React, { useEffect, useState } from "react";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { portfolioStats, fmtMoney } from "@/lib/calculations";
import { refreshAllPrices } from "@/lib/refreshPrices";
import { Palette, Flame, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export default function Header() {
  const { state, update } = useData();
  const { theme, setTheme, themes } = useTheme();
  const [now, setNow] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const stats = portfolioStats(state.holdings || []);
  const streak = state.streak?.count || 0;

  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    const t = toast.loading(`Refreshing prices…`);
    try {
      const updated = await refreshAllPrices(state.holdings || [], state, (i, n, sym) => {
        toast.loading(`Refreshing ${sym} (${i}/${n})…`, { id: t });
      });
      update({ holdings: updated });
      toast.success(`Updated ${updated.length} holdings`, { id: t });
    } catch (e) {
      toast.error("Refresh failed: " + (e.message || "unknown"), { id: t });
    } finally {
      setRefreshing(false);
    }
  };

  const tlabel = (t) =>
    t === "dark-mesh" ? "Dark Mesh" : t === "claude-warm" ? "Claude Warm" : "Perplexity Light";

  return (
    <header className="app-header" data-testid="app-header">
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div className="font-heading" style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.02em" }}>
          THE INVESTMENT TERMINAL
        </div>
        <div className="font-mono" style={{ fontSize: 12, color: "var(--muted-2)" }} data-testid="live-clock">
          {now.toLocaleString("en-CA", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div data-testid="header-portfolio-value" style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span className="font-mono" style={{ fontSize: 11, color: "var(--muted-2)", textTransform: "uppercase", letterSpacing: "0.12em" }}>
            Portfolio
          </span>
          <span className="font-mono tabular" style={{ fontSize: 16, fontWeight: 600, color: "var(--text)" }}>
            {fmtMoney(stats.totalValue)}
          </span>
          <span className="font-mono tabular" style={{ fontSize: 12, color: stats.totalGain >= 0 ? "var(--green)" : "var(--red)" }}>
            {stats.totalGain >= 0 ? "+" : ""}
            {stats.totalGainPct.toFixed(2)}%
          </span>
        </div>
        <div className="streak" data-testid="streak-badge">
          <Flame size={12} strokeWidth={2} /> {streak}
        </div>
        <button
          className="btn btn-ghost"
          onClick={refresh}
          disabled={refreshing}
          data-testid="refresh-prices-btn"
          aria-label="Refresh prices"
          title="Refresh all prices via Finnhub"
          style={{ display: "flex", alignItems: "center", gap: 6 }}
        >
          <RefreshCw size={14} strokeWidth={1.6} className={refreshing ? "alert-pulse" : ""} style={refreshing ? { animation: "spin 1s linear infinite" } : {}} />
          <span style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>{refreshing ? "Refreshing" : "Refresh"}</span>
        </button>
        <div style={{ position: "relative" }}>
          <button
            className="btn btn-ghost"
            onClick={() => setShowPicker((s) => !s)}
            data-testid="theme-picker-toggle"
            aria-label="Theme"
          >
            <Palette size={16} strokeWidth={1.6} />
          </button>
          {showPicker && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "110%",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                padding: 8,
                zIndex: 100,
                minWidth: 180,
                boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
              }}
              data-testid="theme-picker-menu"
            >
              {themes.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setTheme(t);
                    setShowPicker(false);
                  }}
                  className="nav-link"
                  style={{ width: "100%", justifyContent: "space-between", marginBottom: 2 }}
                  data-testid={`theme-option-${t}`}
                >
                  <span>{tlabel(t)}</span>
                  {theme === t && <span style={{ color: "var(--accent)" }}>●</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

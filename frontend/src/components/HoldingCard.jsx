import React from "react";
import { holdingValue, holdingGain, holdingGainPct, fmtMoney, fmtPct } from "@/lib/calculations";
import { signalColor } from "@/lib/quantScore";
import { Star, AlertTriangle, Pencil, Trash2, Activity } from "lucide-react";
import CurrencyFlag from "@/components/CurrencyFlag";

export default function HoldingCard({ h, onEdit, onDelete }) {
  const value = holdingValue(h);
  const gain = holdingGain(h);
  const gainPct = holdingGainPct(h);
  const positive = gain >= 0;
  const isUSD = (h.currency || "CAD").toUpperCase() === "USD";

  const alertHighHit = h.alertHigh != null && h.alertHigh !== "" && h.currentPrice >= parseFloat(h.alertHigh);
  const alertLowHit = h.alertLow != null && h.alertLow !== "" && h.currentPrice <= parseFloat(h.alertLow);
  const hasAlert = alertHighHit || alertLowHit;

  // Flag-based subtle background tint (very light, theme-friendly)
  const bgTint = isUSD
    ? "linear-gradient(135deg, rgba(0, 40, 104, 0.06) 0%, rgba(191, 10, 48, 0.04) 100%)"
    : "linear-gradient(135deg, rgba(213, 43, 30, 0.06) 0%, rgba(213, 43, 30, 0.02) 100%)";

  return (
    <div className="holding-card fade-up" style={{ background: `${bgTint}, var(--surface)` }} data-testid={`holding-card-${h.ticker}`}>
      {hasAlert && (
        <div className={`alert-pulse ${alertHighHit ? "alert-banner-good" : "alert-banner"}`} style={{ marginBottom: 10, padding: "6px 10px", fontSize: 11 }}>
          <AlertTriangle size={12} style={{ display: "inline", marginRight: 4 }} />
          Alert: price {alertHighHit ? "≥ HIGH" : "≤ LOW"} ({alertHighHit ? h.alertHigh : h.alertLow})
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <CurrencyFlag currency={h.currency} size={20} />
            <span className="font-heading" style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.02em" }}>{h.ticker}</span>
            <span className="font-mono" style={{ fontSize: 10, color: "var(--muted)" }}>{h.exchange}</span>
            <span className="font-mono" style={{ fontSize: 10, color: isUSD ? "var(--blue)" : "var(--red)", fontWeight: 600 }}>· {h.currency}</span>
          </div>
          <div className="text-muted-2" style={{ fontSize: 12, fontFamily: "var(--font-body)", marginTop: 4 }}>{h.name}</div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => onEdit?.(h)} data-testid={`edit-${h.ticker}`} aria-label="Edit">
            <Pencil size={12} />
          </button>
          <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => onDelete?.(h)} data-testid={`delete-${h.ticker}`} aria-label="Delete">
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
        <div>
          <div className="font-mono" style={{ fontSize: 10, color: "var(--muted-2)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Shares</div>
          <div className="font-mono tabular" style={{ fontSize: 14 }}>{h.shares}</div>
        </div>
        <div>
          <div className="font-mono" style={{ fontSize: 10, color: "var(--muted-2)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Avg Cost</div>
          <div className="font-mono tabular" style={{ fontSize: 14 }}>{fmtMoney(h.avgCost, h.currency)}</div>
        </div>
        <div>
          <div className="font-mono" style={{ fontSize: 10, color: "var(--muted-2)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Current</div>
          <div className="font-mono tabular" style={{ fontSize: 14 }}>{fmtMoney(h.currentPrice, h.currency)}</div>
        </div>
        <div>
          <div className="font-mono" style={{ fontSize: 10, color: "var(--muted-2)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Value</div>
          <div className="font-mono tabular" style={{ fontSize: 14 }}>{fmtMoney(value, h.currency)}</div>
        </div>
      </div>

      <div className="divider" />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div className="font-mono tabular" style={{ fontSize: 16, color: positive ? "var(--green)" : "var(--red)" }}>
          {fmtMoney(gain, h.currency)} <span style={{ fontSize: 12 }}>({fmtPct(gainPct)})</span>
        </div>
        <div style={{ display: "flex", gap: 2 }} aria-label={`Conviction ${h.conviction || 0}/5`}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              size={12}
              fill={i <= (h.conviction || 0) ? "var(--gold)" : "transparent"}
              stroke="var(--gold)"
              strokeWidth={1.5}
            />
          ))}
        </div>
      </div>

      {h.thesis && (
        <div style={{ marginTop: 10, fontSize: 12, color: "var(--muted-2)", lineHeight: 1.5, fontStyle: "italic", borderLeft: "2px solid var(--border)", paddingLeft: 10 }}>
          {h.thesis}
        </div>
      )}

      <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
        {h.sector && <span className="chip">{h.sector}</span>}
        {h.sleepTest && <span className="chip green">SLEEP TEST ✓</span>}
        {h.enrichment?.signal && (
          <span
            className="chip"
            title={h.enrichment.breakdown?.map((b) => `${b.k}: ${b.v} (+${b.pts} ${b.note})`).join(" · ")}
            style={{ borderColor: signalColor(h.enrichment.signal), color: signalColor(h.enrichment.signal) }}
            data-testid={`quant-${h.ticker}`}
          >
            <Activity size={9} style={{ display: "inline", marginRight: 3 }} />
            {h.enrichment.signal} · {h.enrichment.score}/100
          </span>
        )}
      </div>
    </div>
  );
}

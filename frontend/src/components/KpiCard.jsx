import React from "react";

export default function KpiCard({ label, value, sub, color, testId }) {
  return (
    <div className="kpi-card fade-up" data-testid={testId}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value tabular" style={color ? { color } : {}}>
        {value}
      </div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

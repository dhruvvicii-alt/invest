import React from "react";
import { dailyQuote } from "@/data/quotes";

export default function EmptyState({ title, hint }) {
  const q = dailyQuote();
  return (
    <div className="surface fade-up" style={{ padding: 32, textAlign: "left" }}>
      <div className="font-heading" style={{ fontSize: 20, marginBottom: 8 }}>{title || "Nothing here yet"}</div>
      {hint && <div className="text-muted-2" style={{ fontSize: 13, marginBottom: 18 }}>{hint}</div>}
      <div className="quote-block">
        "{q.q}"
        <div style={{ fontSize: 12, marginTop: 8, fontStyle: "normal", color: "var(--muted-2)", fontFamily: "var(--font-mono)" }}>
          — {q.a}
        </div>
      </div>
    </div>
  );
}

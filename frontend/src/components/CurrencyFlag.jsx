/** Tiny inline SVG flags — kept minimal & semantic, no emoji. */
import React from "react";

export function FlagCAD({ size = 18 }) {
  return (
    <svg width={size} height={(size * 2) / 3} viewBox="0 0 60 40" aria-label="CAD" style={{ borderRadius: 2, display: "inline-block", verticalAlign: "middle" }}>
      <rect width="60" height="40" fill="#fff" />
      <rect x="0" y="0" width="15" height="40" fill="#d52b1e" />
      <rect x="45" y="0" width="15" height="40" fill="#d52b1e" />
      <path d="M30 12 L31.6 16 L36 16 L32.5 18.5 L34 23 L30 20.5 L26 23 L27.5 18.5 L24 16 L28.4 16 Z" fill="#d52b1e" />
    </svg>
  );
}

export function FlagUSD({ size = 18 }) {
  return (
    <svg width={size} height={(size * 2) / 3} viewBox="0 0 60 40" aria-label="USD" style={{ borderRadius: 2, display: "inline-block", verticalAlign: "middle" }}>
      <rect width="60" height="40" fill="#bf0a30" />
      {[1, 3, 5, 7, 9].map((i) => (
        <rect key={i} x="0" y={i * 4} width="60" height="4" fill="#fff" />
      ))}
      <rect width="26" height="22" fill="#002868" />
      {[3, 7, 11, 15, 19].map((cx) =>
        [3, 7, 11, 15, 19].map((cy) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1" fill="#fff" />
        ))
      )}
    </svg>
  );
}

export default function CurrencyFlag({ currency, size = 18 }) {
  if ((currency || "").toUpperCase() === "USD") return <FlagUSD size={size} />;
  return <FlagCAD size={size} />;
}

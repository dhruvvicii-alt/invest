import React from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Briefcase, ScrollText, Calculator, BookOpen, GraduationCap, Trophy, LineChart, Settings as SettingsIcon } from "lucide-react";

const NAV = [
  { to: "/", num: 1, label: "Dashboard", icon: LayoutDashboard },
  { to: "/portfolio", num: 2, label: "Portfolio", icon: Briefcase },
  { to: "/journal", num: 3, label: "Trade Journal", icon: ScrollText },
  { to: "/tools", num: 4, label: "Tools", icon: Calculator },
  { to: "/wisdom", num: 5, label: "Wisdom Corner", icon: BookOpen },
  { to: "/academy", num: 6, label: "Academy", icon: GraduationCap },
  { to: "/goals", num: 7, label: "Goals", icon: Trophy },
  { to: "/analyse", num: 8, label: "Stock Analyser", icon: LineChart },
];

export default function Sidebar() {
  const { pathname } = useLocation();
  return (
    <>
      <aside className="sidebar" data-testid="sidebar">
        <div style={{ padding: "8px 12px 18px" }}>
          <div className="font-heading" style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--text)" }}>
            The Investment
          </div>
          <div className="font-heading" style={{ fontSize: 18, fontWeight: 700, color: "var(--accent)", letterSpacing: "-0.02em" }}>
            Terminal
          </div>
          <div className="font-mono" style={{ fontSize: 10, color: "var(--muted)", marginTop: 4, letterSpacing: "0.1em" }}>
            v1.0 · DHRUV
          </div>
        </div>
        <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {NAV.map(({ to, num, label, icon: Icon }) => {
            const active = pathname === to;
            return (
              <Link key={to} to={to} className={`nav-link ${active ? "active" : ""}`} data-testid={`nav-${label.toLowerCase().replace(/\s+/g, "-")}`}>
                <Icon size={16} strokeWidth={1.6} />
                <span style={{ flex: 1 }}>{label}</span>
                <span className="font-mono" style={{ fontSize: 10, color: "var(--muted)" }}>{num}</span>
              </Link>
            );
          })}
        </nav>
        <div style={{ marginTop: "auto", padding: "12px 8px", borderTop: "1px solid var(--border)" }}>
          <Link to="/settings" className={`nav-link ${pathname === "/settings" ? "active" : ""}`} data-testid="nav-settings">
            <SettingsIcon size={16} strokeWidth={1.6} />
            <span>Settings</span>
          </Link>
        </div>
      </aside>
      <nav className="top-nav" data-testid="top-nav">
        {NAV.map(({ to, num, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link key={to} to={to} className={`nav-link ${active ? "active" : ""}`} data-testid={`topnav-${label.toLowerCase().replace(/\s+/g, "-")}`}>
              <Icon size={14} strokeWidth={1.6} />
              <span>{label}</span>
            </Link>
          );
        })}
        <Link to="/settings" className={`nav-link ${useLocation().pathname === "/settings" ? "active" : ""}`}>
          <SettingsIcon size={14} strokeWidth={1.6} />
          <span>Settings</span>
        </Link>
      </nav>
    </>
  );
}

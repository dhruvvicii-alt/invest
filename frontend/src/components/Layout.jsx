import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";

const KEYMAP = { 1: "/", 2: "/portfolio", 3: "/journal", 4: "/tools", 5: "/wisdom", 6: "/academy", 7: "/goals", 8: "/analyse" };

export default function Layout({ children }) {
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.metaKey || e.ctrlKey) return;
      const path = KEYMAP[e.key];
      if (path) navigate(path);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [navigate]);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <Header />
        <main className="page-content fade-up">{children}</main>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { useData } from "@/context/DataContext";
import LockScreen from "@/components/LockScreen";
import axios from "axios";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const IDLE_KEY = "it_unlocked_at";

export default function LockGate({ children }) {
  const { state, update, hydrated } = useData();
  const [unlocked, setUnlocked] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // 1) Process Emergent Auth callback (#session_id=xxx) BEFORE anything else
  useEffect(() => {
    const hash = window.location.hash || "";
    if (hash.includes("session_id=")) {
      const m = hash.match(/session_id=([^&]+)/);
      const sid = m?.[1];
      if (sid) {
        setProcessing(true);
        axios.get(`${API}/auth/google`, { params: { session_id: sid } })
          .then((r) => {
            const u = r.data;
            update({
              profile: {
                name: u.name || "Dhruv",
                email: u.email || null,
                photo: u.picture || null,
                googleLinked: true,
              },
            });
            // Clear hash
            window.history.replaceState({}, "", window.location.pathname);
            // Mark as unlocked
            localStorage.setItem(IDLE_KEY, String(Date.now()));
            setUnlocked(true);
            toast.success(`Welcome, ${u.name?.split(" ")[0] || "back"}!`);
          })
          .catch((e) => {
            toast.error("Google sign-in failed: " + (e.response?.data?.detail || e.message));
            window.history.replaceState({}, "", window.location.pathname);
          })
          .finally(() => {
            setProcessing(false);
            setAuthChecked(true);
          });
        return;
      }
    }
    setAuthChecked(true);
  }, [update]);

  // 2) After hydration: decide if locked
  useEffect(() => {
    if (!hydrated || !authChecked || processing) return;
    if (!state.lock?.passcodeHash) {
      // No passcode yet → first-time setup, but we'll show lock screen IF user wants.
      // Default: unlocked until they set a passcode in Settings
      setUnlocked(true);
      return;
    }
    // Has passcode: check idle window
    const last = parseInt(localStorage.getItem(IDLE_KEY) || "0", 10);
    const idleMs = (state.lock?.idleMinutes || 15) * 60 * 1000;
    if (last && Date.now() - last < idleMs) {
      setUnlocked(true);
    } else {
      setUnlocked(false);
    }
  }, [hydrated, authChecked, processing, state.lock]);

  // 3) Idle timer + activity tracking
  useEffect(() => {
    if (!unlocked || !state.lock?.passcodeHash) return;
    let lastActivity = Date.now();
    const onActivity = () => {
      lastActivity = Date.now();
      localStorage.setItem(IDLE_KEY, String(lastActivity));
    };
    const events = ["mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const interval = setInterval(() => {
      const idleMs = (state.lock?.idleMinutes || 15) * 60 * 1000;
      if (Date.now() - lastActivity > idleMs) {
        setUnlocked(false);
        toast.message("Locked due to inactivity");
      }
    }, 30000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(interval);
    };
  }, [unlocked, state.lock]);

  if (!hydrated || processing || !authChecked) {
    return (
      <div style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", color: "var(--muted-2)", fontFamily: "var(--font-mono)", fontSize: 12 }}>
        {processing ? "Signing you in…" : "Loading…"}
      </div>
    );
  }

  if (!unlocked) {
    return <LockScreen onUnlock={() => { localStorage.setItem(IDLE_KEY, String(Date.now())); setUnlocked(true); }} />;
  }

  return children;
}

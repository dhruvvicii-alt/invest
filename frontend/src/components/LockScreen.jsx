/**
 * LockScreen — iPhone-style 4-digit passcode + optional Google sign-in.
 * Premium feel: profile photo glow, dynamic dot animation, shake on wrong.
 * REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
 */
import React, { useState, useEffect, useCallback } from "react";
import { useData } from "@/context/DataContext";
import { sha256Hex } from "@/lib/crypto";
import { Delete, LogIn, Lock as LockIcon, Camera } from "lucide-react";
import { dailyQuote } from "@/data/quotes";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function LockScreen({ onUnlock }) {
  const { state, update } = useData();
  const [code, setCode] = useState("");
  const [shake, setShake] = useState(false);
  const [setupMode, setSetupMode] = useState(!state.lock?.passcodeHash);
  const [setupStep, setSetupStep] = useState("create"); // "create" or "confirm"
  const [setupFirst, setSetupFirst] = useState("");

  const profile = state.profile || {};
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();
  const quote = dailyQuote();

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const submit = useCallback(async (entered) => {
    if (setupMode) {
      if (setupStep === "create") {
        setSetupFirst(entered);
        setSetupStep("confirm");
        setCode("");
        return;
      }
      // confirm step
      if (entered !== setupFirst) {
        triggerShake();
        setCode("");
        setSetupStep("create");
        setSetupFirst("");
        return;
      }
      const hash = await sha256Hex(entered);
      update({ lock: { ...state.lock, enabled: true, passcodeHash: hash, idleMinutes: state.lock?.idleMinutes || 15 } });
      onUnlock();
      return;
    }
    // Normal unlock
    const hash = await sha256Hex(entered);
    if (hash === state.lock?.passcodeHash) {
      onUnlock();
    } else {
      triggerShake();
      setCode("");
    }
  }, [setupMode, setupStep, setupFirst, state.lock, update, onUnlock]);

  useEffect(() => {
    if (code.length === 4) submit(code);
  }, [code, submit]);

  const press = (d) => {
    if (code.length >= 4) return;
    setCode(code + d);
  };
  const back = () => setCode(code.slice(0, -1));

  // Keyboard
  useEffect(() => {
    const h = (e) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") back();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const startGoogleSignIn = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const photoUpload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1024 * 1024) { alert("Photo must be < 1MB"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => update({ profile: { ...state.profile, photo: ev.target.result } });
    reader.readAsDataURL(f);
  };

  const titleText = setupMode
    ? setupStep === "create" ? "Create your passcode" : "Confirm your passcode"
    : `${greeting}${profile.name ? ", " + profile.name.split(" ")[0] : ""}.`;

  const subText = setupMode
    ? setupStep === "create" ? "Choose a 4-digit code. You'll enter this each time you open the terminal." : "Re-enter to confirm."
    : "Enter your passcode";

  return (
    <div data-testid="lock-screen" style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "var(--bg)", display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", padding: 24,
      overflow: "auto",
    }}>
      <div className="lock-bg" />
      <div className="fade-up" style={{ position: "relative", zIndex: 2, textAlign: "center", width: "100%", maxWidth: 380 }}>
        {/* Profile photo */}
        <label style={{ position: "relative", display: "inline-block", cursor: setupMode ? "pointer" : "default" }}>
          <div className="lock-avatar" data-testid="lock-avatar">
            {profile.photo ? (
              <img src={profile.photo} alt="profile" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
            ) : (
              <div className="font-heading" style={{ fontSize: 38, fontWeight: 700, color: "var(--accent)" }}>
                {(profile.name || "D").charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          {setupMode && !profile.photo && (
            <div style={{ position: "absolute", bottom: 4, right: 4, background: "var(--accent)", borderRadius: "50%", padding: 6, color: "var(--bg)" }}>
              <Camera size={14} />
            </div>
          )}
          {setupMode && (
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={photoUpload} data-testid="lock-photo-upload" />
          )}
        </label>

        <div className="font-heading" style={{ fontSize: 28, fontWeight: 700, marginTop: 18, letterSpacing: "-0.02em" }}>
          {titleText}
        </div>
        <div className="text-muted-2" style={{ fontSize: 13, marginTop: 4, fontFamily: "var(--font-body)" }}>{subText}</div>

        {/* Dot indicator */}
        <div className={`pin-dots ${shake ? "shake" : ""}`} style={{ marginTop: 28 }} data-testid="pin-dots">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`pin-dot ${code.length > i ? "filled" : ""}`} />
          ))}
        </div>

        {/* Number pad */}
        <div className="pin-pad" style={{ marginTop: 32 }}>
          {["1","2","3","4","5","6","7","8","9"].map((d) => (
            <button key={d} className="pin-key" onClick={() => press(d)} data-testid={`pin-${d}`}>{d}</button>
          ))}
          <div />
          <button className="pin-key" onClick={() => press("0")} data-testid="pin-0">0</button>
          <button className="pin-key pin-back" onClick={back} aria-label="back" data-testid="pin-back">
            <Delete size={20} />
          </button>
        </div>

        {/* Google sign-in */}
        {!setupMode && !profile.googleLinked && (
          <button className="btn" style={{ marginTop: 28, width: "100%", padding: "12px 16px", fontSize: 13 }} onClick={startGoogleSignIn} data-testid="google-signin-btn">
            <LogIn size={14} style={{ display: "inline", marginRight: 8 }} /> Sign in with Google to personalise
          </button>
        )}
        {setupMode && (
          <button className="btn btn-ghost" style={{ marginTop: 18, fontSize: 12 }} onClick={startGoogleSignIn}>
            Or sign in with Google
          </button>
        )}

        {/* Quote */}
        <div style={{ marginTop: 32, padding: "16px 18px", borderTop: "1px solid var(--border)", fontSize: 12, color: "var(--muted-2)", fontStyle: "italic", fontFamily: "var(--font-heading)", lineHeight: 1.5 }}>
          "{quote.q}"
          <div style={{ marginTop: 6, fontStyle: "normal", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--muted)" }}>— {quote.a}</div>
        </div>

        <div className="font-mono" style={{ marginTop: 14, fontSize: 9, color: "var(--muted)", letterSpacing: "0.15em" }}>
          <LockIcon size={9} style={{ display: "inline", marginRight: 4 }} /> THE INVESTMENT TERMINAL
        </div>
      </div>
    </div>
  );
}

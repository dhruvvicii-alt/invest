import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { readLocal, writeLocal, fetchRemoteState, schedulePush } from "@/lib/storage";
import { initialState } from "@/lib/seed";

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [state, setState] = useState(() => readLocal() || initialState());
  const [hydrated, setHydrated] = useState(false);

  // First-load: try remote merge, then mark streak
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const remote = await fetchRemoteState();
      if (!cancelled && remote && remote.meta && remote.meta.seedVersion) {
        // Only adopt remote when it's a real serialized state (has meta.seedVersion).
        // Partial states (e.g., from external API tests) won't accidentally wipe seed data.
        const local = readLocal();
        if (!local) {
          setState(remote);
          writeLocal(remote);
        }
      }
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist + sync on every change
  useEffect(() => {
    if (!hydrated) return;
    writeLocal(state);
    schedulePush(state);
  }, [state, hydrated]);

  // Streak tracker
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    setState((s) => {
      const last = s.streak?.lastOpenDate;
      if (last === today) return s;
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const cur = s.streak?.count || 0;
      const newCount = last === yesterday ? cur + 1 : 1;
      return { ...s, streak: { lastOpenDate: today, count: newCount } };
    });
  }, []);

  const update = useCallback((patch) => {
    setState((s) => (typeof patch === "function" ? patch(s) : { ...s, ...patch }));
  }, []);

  const updateField = useCallback((path, value) => {
    setState((s) => ({ ...s, [path]: value }));
  }, []);

  const replaceAll = useCallback((newState) => {
    setState(newState);
  }, []);

  const resetAll = useCallback(() => {
    const fresh = initialState();
    setState(fresh);
    writeLocal(fresh);
  }, []);

  const value = useMemo(
    () => ({ state, update, updateField, replaceAll, resetAll, hydrated }),
    [state, update, updateField, replaceAll, resetAll, hydrated]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
};

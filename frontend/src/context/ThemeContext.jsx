import React, { createContext, useContext, useEffect, useState } from "react";

const THEMES = ["dark-mesh", "claude-warm", "perplexity-light"];
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const t = localStorage.getItem("it_theme");
      return THEMES.includes(t) ? t : "dark-mesh";
    } catch (e) {
      return "dark-mesh";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("it_theme", theme);
    } catch (e) {}
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

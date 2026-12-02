import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);
const KEY = "studypair-theme"; // "light" | "dark"; absent = follow the system
const THEME_COLORS = { dark: "#000000", light: "#0e7490" };
const ORDER = ["system", "light", "dark"];

const systemQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

function readChoice() {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : "system";
  } catch {
    return "system";
  }
}

/** Mirrors the choice into <meta name="color-scheme">, data-theme (resolved) and theme-color. */
function applyTheme(choice, systemDark) {
  const dark = choice === "system" ? systemDark : choice === "dark";
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = choice === "system" ? "light dark" : choice;
  root.dataset.theme = dark ? "dark" : "light";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    if (choice !== "system") m.content = THEME_COLORS[choice];
    else m.content = m.media.includes("dark") ? THEME_COLORS.dark : THEME_COLORS.light;
  });
}

export function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(readChoice);
  const [systemDark, setSystemDark] = useState(() => systemQuery().matches);
  const isDark = choice === "system" ? systemDark : choice === "dark";

  useEffect(() => {
    const mq = systemQuery();
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    const onStorage = (e) => e.key === KEY && setChoice(readChoice());
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    applyTheme(choice, systemDark);
  }, [choice, systemDark]);

  const setTheme = useCallback((next) => {
    try {
      if (next === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch {
      /* storage blocked: still apply for this session */
    }
    setChoice(next);
  }, []);

  // system -> light -> dark -> system
  const cycleTheme = useCallback(() => setTheme(ORDER[(ORDER.indexOf(choice) + 1) % ORDER.length]), [choice, setTheme]);
  const toggleTheme = useCallback(() => setTheme(isDark ? "light" : "dark"), [isDark, setTheme]);

  const value = useMemo(() => ({ theme: choice, isDark, setTheme, cycleTheme, toggleTheme }), [choice, isDark, setTheme, cycleTheme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside a ThemeProvider");
  return ctx;
}

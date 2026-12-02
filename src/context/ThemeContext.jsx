import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);
const KEY = "studypair-theme"; // "dark" | "light"; absent = follow the system
const THEME_COLORS = { dark: "#000000", light: "#f6f8f8" };

const systemQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

function readOverride() {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

/** Reflects the override into <meta name="color-scheme">, data-theme (legacy `dark:` utilities) and theme-color. */
function applyTheme(override, systemDark) {
  const dark = override ? override === "dark" : systemDark;
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = override ?? "light dark";
  root.dataset.theme = dark ? "dark" : "light";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    // With an override the media-query variants are meaningless, so pin both.
    if (override) m.content = THEME_COLORS[override];
    else m.content = m.media.includes("dark") ? THEME_COLORS.dark : THEME_COLORS.light;
  });
  return dark;
}

export function ThemeProvider({ children }) {
  const [override, setOverride] = useState(readOverride);
  const [systemDark, setSystemDark] = useState(() => systemQuery().matches);
  const isDark = override ? override === "dark" : systemDark;

  useEffect(() => {
    const mq = systemQuery();
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    // Stay in sync with other tabs
    const onStorage = (e) => e.key === KEY && setOverride(readOverride());
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    applyTheme(override, systemDark);
  }, [override, systemDark]);

  // Toggle = pick the opposite of what is rendered. If that equals the system
  // preference we drop the override (follow the system) instead of pinning it.
  const toggleTheme = useCallback(() => {
    const target = isDark ? "light" : "dark";
    const next = target === (systemDark ? "dark" : "light") ? null : target;
    try {
      if (next) localStorage.setItem(KEY, next);
      else localStorage.removeItem(KEY);
    } catch {
      /* storage blocked: still apply for this session */
    }
    setOverride(next);
  }, [isDark, systemDark]);

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside a ThemeProvider");
  return ctx;
}

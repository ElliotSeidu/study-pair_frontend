import { Sun, Moon, Monitor } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const NEXT = { system: "light", light: "dark", dark: "system" };
const LABEL = { system: "System theme", light: "Light mode", dark: "Dark mode" };
const ICON = { system: Monitor, light: Sun, dark: Moon };

/**
 * The one theme control used everywhere (landing, app shell, auth pages).
 * Three states: system -> light -> dark. The label says what the current state is and what a press does.
 */
export default function ThemeToggle({ className = "" }) {
  const { theme, cycleTheme } = useTheme();
  const Icon = ICON[theme];
  const next = NEXT[theme];
  const label = `${LABEL[theme]} is on. Switch to ${LABEL[next].toLowerCase()}`;

  return (
    <button type="button" onClick={cycleTheme} className={`btn btn-ghost btn-icon theme-toggle ${className}`} aria-label={label} title={label}>
      <Icon aria-hidden="true" />
    </button>
  );
}

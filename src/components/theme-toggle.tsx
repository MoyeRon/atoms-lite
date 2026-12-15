"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "atoms-lite-theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    const readCurrent = (): "light" | "dark" =>
      document.documentElement.classList.contains("dark") ? "dark" : "light";
    setTheme(readCurrent());

    const onSync = () => setTheme(readCurrent());
    window.addEventListener("atoms-theme-change", onSync);
    return () => window.removeEventListener("atoms-theme-change", onSync);
  }, []);

  function selectTheme(next: "light" | "dark") {
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures
    }
    setTheme(next);
    window.dispatchEvent(new CustomEvent("atoms-theme-change", { detail: next }));
  }

  return (
    <div
      role="group"
      aria-label="切换黑白配色"
      className="inline-flex items-center rounded-full border border-line bg-surface p-0.5 text-[11px] font-medium"
    >
      <button
        type="button"
        onClick={() => selectTheme("light")}
        aria-pressed={theme === "light"}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
          theme === "light"
            ? "bg-btnBg text-btnInk"
            : "text-muted hover:text-ink"
        }`}
        title="切换为浅色白底风格"
      >
        <Sun className="h-3 w-3" />
        <span>浅色</span>
      </button>
      <button
        type="button"
        onClick={() => selectTheme("dark")}
        aria-pressed={theme === "dark"}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
          theme === "dark"
            ? "bg-btnBg text-btnInk"
            : "text-muted hover:text-ink"
        }`}
        title="切换为深色黑底风格"
      >
        <Moon className="h-3 w-3" />
        <span>深色</span>
      </button>
    </div>
  );
}

"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const stored = localStorage.getItem("frameforge-theme");
    const next = stored ? stored === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    queueMicrotask(() => setDark(next));
  }, []);
  function toggle() { const next = !dark; setDark(next); document.documentElement.dataset.theme = next ? "dark" : "light"; localStorage.setItem("frameforge-theme", next ? "dark" : "light"); }
  return <button type="button" onClick={toggle} className="grid size-10 place-items-center rounded-xl border border-line bg-panel text-muted hover:text-foreground" aria-label={`Switch to ${dark ? "light" : "dark"} mode`}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>;
}

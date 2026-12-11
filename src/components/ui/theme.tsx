"use client";

import { useCallback, useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "theme";

/**
 * Runs in <head> before first paint, so the page never flashes the wrong
 * theme. Dark is the default for everyone; only a stored "light" choice
 * (from the toggle) turns it off. Kept tiny and dependency-free on purpose.
 */
export const themeScript = `(()=>{try{var t=localStorage.getItem("${STORAGE_KEY}");var d=t!=="light";document.documentElement.classList.toggle("dark",d);if(sessionStorage.getItem("world")==="1")document.documentElement.setAttribute("data-world","")}catch(e){}})()`;

type Theme = "light" | "dark";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const getSnapshot = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");
const getServerSnapshot = (): Theme | null => null;

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setTheme = useCallback((next: Theme) => {
    const root = document.documentElement;
    const apply = () => {
      root.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* private mode: theme still applies for this visit */
      }
    };
    // Cross-fade with the View Transitions API where it exists.
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      doc.startViewTransition(apply);
    } else {
      apply();
    }
  }, []);

  const toggle = useCallback(() => setTheme(getSnapshot() === "dark" ? "light" : "dark"), [setTheme]);

  return { theme, setTheme, toggle };
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn("ui-fast hit-area grid size-6 cursor-pointer place-items-center rounded-md text-muted-foreground hover:text-foreground", className)}
    >
      {/* Both icons render; CSS picks one, so there is no hydration flash. */}
      <SunIcon size={15} className="hidden dark:block" />
      <MoonIcon size={15} className="dark:hidden" />
    </button>
  );
}

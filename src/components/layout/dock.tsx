"use client";

import { useLenis } from "lenis/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ModKeyHint, openCommandMenu } from "@/components/command-menu";
import { HomeIcon, MoonIcon, SearchIcon, SunIcon } from "@/components/ui/icons";
import { setWorld, savedWorld } from "@/components/layout/world-mode";
import { useTheme } from "@/components/ui/theme";
import { cn } from "@/lib/utils";

function subscribeWorld(cb: () => void) {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-world"],
  });
  return () => o.disconnect();
}

/**
 * The floating dock: jump menu, theme, a way home (off the home page),
 * the # world switch, then back to top. Always there, in
 * the same place.
 */
export function Dock() {
  const { theme, toggle } = useTheme();
  const lenis = useLenis();
  const home = usePathname() === "/";
  const world = useSyncExternalStore(
    subscribeWorld,
    () => document.documentElement.hasAttribute("data-world"),
    () => false,
  );

  // # mode follows you from page to page for the rest of the visit.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-world", savedWorld());
  }, []);

  function toTop() {
    if (lenis) lenis.scrollTo(0, { duration: 1.2 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const btn =
    "ui-fast hit-area grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <nav
      aria-label="Quick actions"
      className={cn(
        "dock fixed inset-x-0 bottom-5 z-[65] mx-auto flex w-fit items-center gap-1 rounded-full border border-border bg-card/80 p-1.5 shadow-card backdrop-blur-xl",
        "animate-[rise-in_700ms_var(--ease-out-soft)_400ms_both]",
      )}
    >
      <button
        type="button"
        onClick={openCommandMenu}
        aria-haspopup="dialog"
        className="ui-fast flex h-8 cursor-pointer items-center gap-2 rounded-full bg-muted/70 pr-1.5 pl-3 text-sm text-muted-foreground hover:text-foreground"
      >
        <SearchIcon size={14} />
        <span>Jump anywhere</span>
        <kbd className="rounded-md border border-border bg-background px-1.5 py-0.5 font-pixel text-[10px] leading-none">
          <ModKeyHint />
        </kbd>
      </button>
      <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
      <button type="button" onClick={toggle} className={btn} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
        <SunIcon size={15} className="hidden dark:block" />
        <MoonIcon size={15} className="dark:hidden" />
      </button>
      {home ? null : (
        <Link href="/" scroll className={btn} aria-label="Home">
          <HomeIcon size={15} />
        </Link>
      )}
      <button
        type="button"
        onClick={() => setWorld(!world)}
        className={cn(btn, world && "bg-muted text-accent")}
        aria-pressed={world}
        aria-label="Lo-fi sketch: how this site started"
        title={world ? "Back to the final" : "How it started: the lo-fi sketch"}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <path d="M8 3v18M16 3v18M3 8h18M3 16h18" />
        </svg>
      </button>
      <ScrollProgress onTop={toTop} />
    </nav>
  );
}

const RING = 2 * Math.PI * 9;
const NEAR_END = 0.94;

/**
 * A ring that fills as you scroll. Near the end of the page an arrow fades
 * into it and it becomes a "back to top" button. The ring is written to the
 * DOM directly on scroll, so scrolling never re-renders React.
 */
function ScrollProgress({ onTop }: { onTop: () => void }) {
  const arc = useRef<SVGCircleElement>(null);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      arc.current?.setAttribute("stroke-dashoffset", String(RING * (1 - p)));
      setAtEnd(p >= NEAR_END);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={atEnd ? onTop : undefined}
      aria-label={atEnd ? "Back to top" : "Scroll progress"}
      aria-disabled={!atEnd}
      className={cn(
        "ui-fast hit-area grid size-8 place-items-center rounded-full text-muted-foreground",
        atEnd ? "cursor-pointer hover:bg-muted hover:text-foreground" : "cursor-default",
      )}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="-rotate-90">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.75" />
        <circle
          ref={arc}
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeDasharray={RING}
          strokeDashoffset={RING}
          className={cn("transition-colors duration-300", atEnd && "text-foreground")}
        />
        <path
          d="m10.5 8.5 3.5 3.5-3.5 3.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(
            "origin-center transition-[opacity,scale] duration-300 ease-(--ease-out-soft)",
            atEnd ? "scale-100 opacity-100" : "scale-50 opacity-0",
          )}
        />
      </svg>
    </button>
  );
}

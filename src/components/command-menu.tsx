"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRightIcon, SearchIcon } from "@/components/ui/icons";
import { useTheme } from "@/components/ui/theme";
import { cn } from "@/lib/utils";

export type CommandItem = {
  id: string;
  label: string;
  group: string;
  hint?: string;
  keywords?: string;
  action:
    | { type: "link"; href: string; external?: boolean }
    | { type: "copy"; value: string }
    | { type: "theme" };
};

const OPEN_EVENT = "command-menu:open";

/** Open the menu from anywhere (buttons, desk tile). */
export function openCommandMenu() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const noopSubscribe = () => () => {};

/** "⌘" on Apple devices, "Ctrl" elsewhere. Server and first paint say "⌘". */
export function useModKey() {
  return useSyncExternalStore(noopSubscribe, () => (isMac() ? "⌘" : "Ctrl"), () => "⌘");
}

export function ModKeyHint() {
  const mod = useModKey();
  return <>{mod === "⌘" ? "⌘K" : "Ctrl K"}</>;
}

export function CommandMenuTrigger({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={openCommandMenu} className={className} aria-haspopup="dialog">
      {children}
    </button>
  );
}

function matches(item: CommandItem, q: string) {
  if (!q) return true;
  const hay = `${item.label} ${item.group} ${item.keywords ?? ""}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((word) => hay.includes(word));
}

export function CommandMenu({ items }: { items: CommandItem[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const router = useRouter();
  const { toggle } = useTheme();
  const listId = useId();

  const results = useMemo(() => items.filter((i) => matches(i, query)), [items, query]);

  const open = useCallback(() => {
    const d = dialogRef.current;
    if (!d || d.open) return;
    setQuery("");
    setActive(0);
    d.showModal();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const close = useCallback(() => dialogRef.current?.close(), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) close();
        else open();
      }
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, open);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, open);
    };
  }, [open, close]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(t);
  }, [toast]);

  // Keep the highlighted row in view.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  async function run(item: CommandItem | undefined) {
    if (!item) return;
    const a = item.action;
    if (a.type === "link") {
      close();
      if (a.external) window.open(a.href, "_blank", "noopener,noreferrer");
      else router.push(a.href);
    } else if (a.type === "copy") {
      try {
        await navigator.clipboard.writeText(a.value);
        setToast("Copied to clipboard");
      } catch {
        setToast("Couldn't reach the clipboard");
      }
      close();
    } else {
      close();
      toggle();
    }
  }

  function onInputKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      void run(results[active]);
    }
  }

  let lastGroup = "";

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-label="Command menu"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-card backdrop:bg-black/25 backdrop:backdrop-blur-[2px] open:animate-[rise-in_220ms_var(--ease-out-soft)]"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <SearchIcon size={16} className="shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            placeholder="Jump to a project, copy my email, switch theme…"
            aria-label="Search commands"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${results[active].id}` : undefined}
            autoComplete="off"
            spellCheck={false}
            className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground/70"
          />
          <kbd className="type-kicker shrink-0 rounded border border-border px-1.5 py-0.5 text-[0.65rem] text-muted-foreground">esc</kbd>
        </div>

        <ul ref={listRef} id={listId} data-lenis-prevent role="listbox" aria-label="Commands" className="no-scrollbar max-h-[min(24rem,60vh)] overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches &ldquo;{query}&rdquo;.</li>
          ) : (
            results.map((item, index) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              return (
                <li key={item.id} role="presentation">
                  {showGroup ? (
                    <p role="presentation" className="type-kicker px-3 pt-3 pb-1.5 text-[0.65rem] text-muted-foreground/80">
                      {item.group}
                    </p>
                  ) : null}
                  <div
                    id={`${listId}-${item.id}`}
                    role="option"
                    aria-selected={index === active}
                    data-index={index}
                    onMouseMove={() => setActive(index)}
                    onClick={() => void run(item)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm",
                      index === active ? "bg-muted text-foreground" : "text-foreground/85",
                    )}
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                      {item.hint}
                      {item.action.type === "link" && item.action.external ? <ArrowUpRightIcon size={13} /> : null}
                    </span>
                  </div>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-border px-4 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-3">
            <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> move</span>
            <span><Kbd>↵</Kbd> open</span>
          </span>
          <span className="type-kicker text-[0.65rem]">nb://cmd</span>
        </div>
      </dialog>

      <div
        role="status"
        aria-live="polite"
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-8 z-[70] mx-auto w-fit rounded-full border border-border bg-card px-4 py-1.5 text-sm shadow-card ui-fast",
          toast ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        )}
      >
        {toast}
      </div>
    </>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-border px-1 font-sans text-[0.7rem]">{children}</kbd>;
}

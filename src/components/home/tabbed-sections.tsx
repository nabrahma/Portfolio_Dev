"use client";

import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type Tab = { id: string; label: string; content: ReactNode };

/**
 * A segmented control over several sections. Every panel is rendered on
 * the server and stays in the HTML (crawlers and no-JS readers get all of
 * it); only the active one is shown. Arrow keys move between tabs.
 */
export function TabbedSections({ tabs }: { tabs: Tab[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const reduce = useReducedMotion();
  const uid = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    const id = tabs[next].id;
    setActive(id);
    refs.current[id]?.focus();
  }

  return (
    <div>
      <div className="no-scrollbar -my-2 flex overflow-x-auto py-2 pr-6 [mask-image:linear-gradient(to_right,#000_calc(100%-1.5rem),transparent)] sm:[mask-image:none]">
        <div role="tablist" aria-label="More about me" className="relative isolate flex shrink-0 rounded-full bg-muted/70 p-1">
          {tabs.map((tab, i) => {
            const selected = tab.id === active;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  refs.current[tab.id] = el;
                }}
                id={`${uid}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${uid}-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(tab.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cn(
                  "relative isolate shrink-0 cursor-pointer rounded-full px-3 py-1 text-sm font-medium select-none ui-fast",
                  selected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {selected ? (
                  <motion.span
                    layoutId={`${uid}-pill`}
                    aria-hidden="true"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 38 }}
                    className="absolute inset-0 -z-10 rounded-full border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-muted"
                  />
                ) : null}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <div
            key={tab.id}
            id={`${uid}-panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${tab.id}`}
            hidden={!selected}
            className={cn("pt-6 [&>section>h2:first-child]:sr-only [&>section>h2:first-child+p]:mt-0", selected && "animate-[rise-in_320ms_var(--ease-out-soft)]")}
          >
            {tab.content}
          </div>
        );
      })}
    </div>
  );
}

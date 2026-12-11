"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useId, useState } from "react";
import { ChevronIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** A row that expands to show more detail, with an animated height. */
export function Disclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const id = useId();

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="group ui-fast relative block w-full cursor-pointer text-left"
      >
        {summary}
        <ChevronIcon
          size={14}
          aria-hidden="true"
          className={cn(
            "ui-fast absolute top-1.5 -left-5 hidden text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 md:block",
            open && "rotate-90 opacity-100",
          )}
        />
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={id}
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-3">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

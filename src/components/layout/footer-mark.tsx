"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { GAP, MARK_H, MARK_W, modulePath, modules, roundStroke } from "@/components/ui/mark";

/**
 * The mark, large. The four modules arrive one at a time, each with its
 * own little motion (the quarter-discs swing in, the stem drops, the
 * circle rolls in), the first time the footer comes into view. Pointing
 * at it gives the circle a little bounce.
 */
const entrances = {
  "quarter-left": { rotate: -90, scale: 0.6 },
  "quarter-right": { rotate: 90, scale: 0.6 },
  stem: { y: -1.2, scale: 0.9 },
  circle: { x: 1.2, rotate: 180, scale: 0.4 },
} as const;

export function FooterMark() {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const show = inView || !!reduce;

  return (
    <div className="mx-auto w-full max-w-[300px] select-none">
      <svg
        ref={ref}
        viewBox={`-0.1 -0.1 ${MARK_W + 0.2} ${MARK_H + 0.2}`}
        className="group/mark block w-full overflow-visible text-foreground"
        role="img"
        aria-label="nb"
        fill="currentColor"
      >
        {modules.map((m, i) => {
          const cx = m.col * (1 + GAP) + 0.5;
          const cy = m.row * (1 + GAP) + (m.kind === "stem" ? 1 + GAP / 2 : 0.5);
          return (
            <motion.g
              key={m.kind}
              initial={reduce ? false : { opacity: 0, x: 0, y: 0, ...entrances[m.kind] }}
              animate={show ? { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 } : undefined}
              transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 + i * 0.12 }}
              style={{ transformOrigin: `${cx}px ${cy}px`, transformBox: "view-box" }}
            >
              <path
                d={modulePath(m)}
                {...roundStroke}
                className={
                  m.kind === "circle"
                    ? "transition-transform duration-500 ease-(--ease-out-soft) group-hover/mark:-translate-y-[0.18px]"
                    : undefined
                }
              />
            </motion.g>
          );
        })}
      </svg>
      <p className="type-kicker mt-6 text-center text-[0.62rem] text-muted-foreground/70">
        Designed and engineered by Nabaskar Brahma
      </p>
    </div>
  );
}

"use client";

import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Words in the headline that do what they say when you point at them:
 *   stack  – the letters drop onto each other like blocks
 *   visual – little pixel-art sprites float up out of the word
 *   open   – the letters spread apart, then close again
 * Purely decorative: screen readers get the plain word. Off under reduced motion.
 */
type Effect = "stack" | "visual" | "open";

const underline =
  "underline decoration-dotted decoration-from-font underline-offset-4 decoration-muted-foreground/50";

/* ---------------------------------------------------- pixel sprites */

const SPRITES = {
  star: ["..#..", "..#..", "#####", ".###.", ".#.#."],
  heart: [".#.#.", "#####", "#####", ".###.", "..#.."],
  diamond: ["..#..", ".###.", "#####", ".###.", "..#.."],
  spark: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  drop: ["..#..", ".###.", ".###.", "#####", ".###."],
} as const;
const SPRITE_KEYS = Object.keys(SPRITES) as (keyof typeof SPRITES)[];
const PALETTE = ["#ff5a36", "#ffb020", "#3ddc84", "#3d8bff", "#b26bff", "#ff4fd8"];

type Particle = { id: number; sprite: keyof typeof SPRITES; color: string; x: number; dx: number; dy: number; rot: number; size: number; delay: number };

function PixelSprite({ sprite, color, size }: { sprite: keyof typeof SPRITES; color: string; size: number }) {
  const rows = SPRITES[sprite];
  return (
    <svg width={size} height={size} viewBox="0 0 5 5" shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        row.split("").map((c, x) =>
          c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={color} opacity={(x + y) % 3 === 0 ? 0.75 : 1} /> : null,
        ),
      )}
    </svg>
  );
}

let nextId = 0;

/* ------------------------------------------------------------- the word */

export function LiveWord({
  word,
  effect,
  plain = false,
  autoplay,
  className,
}: {
  word: string;
  effect: Effect;
  /** Drop the dotted underline, for when the word is a heading on its own. */
  plain?: boolean;
  /** Play once on its own after this many milliseconds. */
  autoplay?: number;
  className?: string;
}) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const reduce = useReducedMotion();
  const busy = useRef(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const letters = word.split("");

  function burst() {
    const batch: Particle[] = Array.from({ length: 9 }, (_, i) => ({
      id: nextId++,
      sprite: SPRITE_KEYS[Math.floor(Math.random() * SPRITE_KEYS.length)],
      color: PALETTE[(i + Math.floor(Math.random() * PALETTE.length)) % PALETTE.length],
      x: 8 + Math.random() * 84, // % across the word
      dx: (Math.random() - 0.5) * 150,
      dy: -(40 + Math.random() * 70),
      rot: (Math.random() - 0.5) * 120,
      size: 12 + Math.round(Math.random() * 3) * 3,
      delay: i * 0.04,
    }));
    setParticles((p) => [...p, ...batch]);
    window.setTimeout(() => setParticles((p) => p.filter((x) => !batch.includes(x))), 1800);
  }

  async function play() {
    if (reduce || busy.current || !scope.current) return;
    busy.current = true;
    const spans = Array.from(scope.current.querySelectorAll<HTMLSpanElement>("[data-l]"));
    const mid = (spans.length - 1) / 2;
    try {
      if (effect === "stack") {
        await Promise.all(
          spans.map((el, i) =>
            animate(el, { y: [-18, 0], opacity: [0, 1] }, { type: "spring", stiffness: 520, damping: 14, delay: i * 0.05 }),
          ),
        );
      } else if (effect === "visual") {
        burst();
        await Promise.all(spans.map((el, i) => animate(el, { y: [0, -3, 0] }, { duration: 0.35, delay: i * 0.035 })));
        await new Promise((r) => setTimeout(r, 450));
      } else {
        await Promise.all(
          spans.map((el, i) => animate(el, { x: [0, (i - mid) * 7, 0] }, { duration: 0.75, times: [0, 0.4, 1], ease: [0.23, 1, 0.32, 1] })),
        );
      }
    } finally {
      busy.current = false;
    }
  }

  useEffect(() => {
    if (autoplay === undefined) return;
    const id = window.setTimeout(play, autoplay);
    return () => window.clearTimeout(id);
    // Play once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <span ref={scope} onPointerEnter={play} className={cn("relative inline-flex cursor-default", !plain && underline, className)}>
      <span className="sr-only">{word}</span>
      {letters.map((ch, i) => (
        <span key={i} data-l aria-hidden="true" className={cn("inline-block whitespace-pre", !plain && underline)}>
          {ch}
        </span>
      ))}
      {effect === "visual" ? (
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/4 z-10 h-0 overflow-visible">
          <AnimatePresence>
            {particles.map((p) => (
              <motion.span
                key={p.id}
                className="absolute"
                style={{ left: `${p.x}%` }}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
                animate={{
                  x: [0, p.dx * 0.4, p.dx],
                  y: [0, p.dy * 0.55, p.dy],
                  opacity: [0, 1, 1, 0],
                  scale: [0.4, 1, 1, 0.8],
                  rotate: [0, p.rot * 0.5, p.rot],
                }}
                transition={{ duration: 1.5, delay: p.delay, ease: [0.22, 1, 0.36, 1], times: [0, 0.35, 1] }}
              >
                {/* a little wing-flap: squash on the x axis */}
                <motion.span
                  className="block"
                  animate={{ scaleX: [1, 0.55, 1] }}
                  transition={{ duration: 0.3, repeat: 4, ease: "easeInOut", delay: p.delay }}
                >
                  <PixelSprite sprite={p.sprite} color={p.color} size={p.size} />
                </motion.span>
              </motion.span>
            ))}
          </AnimatePresence>
        </span>
      ) : null}
    </span>
  );
}

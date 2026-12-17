"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MARK_H, MARK_W, markPath, ROUND } from "@/components/ui/mark";
import type { Render } from "@/content/art";
import { cn } from "@/lib/utils";

const tile = "relative overflow-hidden rounded-2xl border border-border bg-card";

/* -------------------------------------------------------------- the clock */

function zonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { h: get("hour"), m: get("minute"), s: get("second") };
}

/** Where a ray from the centre at `deg` (0 = 12 o'clock) meets a square of half-size `half`. */
function toSquare(deg: number, half: number, inset: number) {
  const a = (deg * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const t = half / Math.max(Math.abs(dx), Math.abs(dy));
  // Rounded so the server and the browser print the same numbers.
  const r = (v: number) => Math.round(v * 1000) / 1000;
  return {
    outer: { x: r(50 + dx * t), y: r(50 + dy * t) },
    inner: { x: r(50 + dx * (t - inset)), y: r(50 + dy * (t - inset)) },
  };
}

const TICKS = Array.from({ length: 60 }, (_, i) => {
  const quarter = i % 15 === 0;
  const hour = i % 5 === 0;
  const { outer, inner } = toSquare(i * 6, 46, quarter ? 9 : hour ? 6 : 3.2);
  return { i, outer, inner, quarter, hour };
});

/**
 * A square watch face that fills the tile: ticks run out to the edges of
 * the square, big numerals at the quarters, capsule hands, and a red
 * second hand that sweeps. requestAnimationFrame writes rotations to the
 * DOM directly, so React does not re-render every frame.
 */
export function ClockTile({ timeZone, label }: { timeZone: string; label: string }) {
  const hourRef = useRef<SVGGElement>(null);
  const minRef = useRef<SVGGElement>(null);
  const secRef = useRef<SVGGElement>(null);
  const [text, setText] = useState<string | null>(null);
  const reduce = useReducedMotion();

  const faceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let id = 0;
    let lastMinute = -1;
    let visible = false;
    const frame = () => {
      if (!visible) return;
      const now = new Date();
      const t = zonedParts(now, timeZone);
      const sec = reduce ? t.s : t.s + now.getMilliseconds() / 1000;
      secRef.current?.setAttribute("transform", `rotate(${sec * 6} 50 50)`);
      minRef.current?.setAttribute("transform", `rotate(${(t.m + sec / 60) * 6} 50 50)`);
      hourRef.current?.setAttribute("transform", `rotate(${((t.h % 12) + t.m / 60) * 30} 50 50)`);
      if (t.m !== lastMinute) {
        lastMinute = t.m;
        setText(`${String(t.h).padStart(2, "0")}:${String(t.m).padStart(2, "0")}`);
      }
      id = reduce ? window.setTimeout(frame, 1000) : requestAnimationFrame(frame);
    };
    const stop = () => (reduce ? clearTimeout(id) : cancelAnimationFrame(id));
    // Only tick while the clock is on screen.
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      stop();
      if (visible) frame();
    });
    if (faceRef.current) io.observe(faceRef.current);
    return () => {
      io.disconnect();
      stop();
    };
  }, [timeZone, reduce]);

  return (
    <div ref={faceRef} className={cn(tile, "aspect-square text-foreground")}>
      <svg viewBox="0 0 100 100" className="block size-full" role="img" aria-label={`Local time, ${label}: ${text ?? ""}`}>
        {TICKS.map((k) => (
          <line
            key={k.i}
            x1={k.inner.x}
            y1={k.inner.y}
            x2={k.outer.x}
            y2={k.outer.y}
            stroke="currentColor"
            strokeOpacity={k.hour ? 1 : 0.35}
            strokeWidth={k.quarter ? 1.6 : k.hour ? 1.2 : 0.5}
            strokeLinecap="round"
          />
        ))}
        {[
          ["12", 50, 30],
          ["3", 71.5, 50],
          ["6", 50, 70.5],
          ["9", 28.5, 50],
        ].map(([n, x, y]) => (
          <text
            key={n}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fill="currentColor"
            className="font-sans text-[13px] font-semibold tracking-tight"
          >
            {n}
          </text>
        ))}

        <g className={cn("transition-opacity duration-700", text ? "opacity-100" : "opacity-0")} stroke="currentColor" strokeLinecap="round">
          <g ref={hourRef}>
            <line x1="50" y1="50" x2="50" y2="44" strokeWidth="1.4" />
            <line x1="50" y1="44" x2="50" y2="31" strokeWidth="4.6" />
          </g>
          <g ref={minRef}>
            <line x1="50" y1="50" x2="50" y2="44" strokeWidth="1.4" />
            <line x1="50" y1="44" x2="50" y2="17" strokeWidth="3.6" />
          </g>
          <g ref={secRef} className="text-accent">
            <line x1="50" y1="58" x2="50" y2="10" stroke="currentColor" strokeWidth="0.8" />
          </g>
        </g>
        <circle cx="50" cy="50" r="2.2" className="fill-card stroke-accent" strokeWidth="1.1" />
      </svg>
    </div>
  );
}

/* ------------------------------------------ the mark, as scattering dots */

type Dot = { hx: number; hy: number; x: number; y: number; vx: number; vy: number };

/**
 * The nb mark sampled into a dot matrix on a canvas. Point at it and the
 * dots flee the cursor, then spring home; click to blow them all apart.
 */
export function DotMarkTile() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    const box = wrap.current;
    if (!el || !box) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    let dots: Dot[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let running = false;
    const pointer = { x: -9999, y: -9999, active: false };
    let color = "#e2531d";

    const build = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = box.clientWidth;
      h = box.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      color = getComputedStyle(box).getPropertyValue("--accent").trim() || color;

      // Sample the mark on a grid by asking the path whether each point is
      // inside it. (Reading pixels back with getImageData stalls the GPU.)
      const scale = (w * 0.66) / MARK_W;
      const ox = (w - MARK_W * scale) / 2;
      const oy = (h - MARK_H * scale) / 2;
      const p = new Path2D(markPath);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.lineWidth = ROUND * 2;
      ctx.lineJoin = "round";
      const step = Math.max(4, Math.round(w / 38));
      const next: Dot[] = [];
      for (let y = step / 2; y < h; y += step)
        for (let x = step / 2; x < w; x += step) {
          const mx = (x - ox) / scale;
          const my = (y - oy) / scale;
          if (ctx.isPointInPath(p, mx, my) || ctx.isPointInStroke(p, mx, my)) next.push({ hx: x, hy: y, x, y, vx: 0, vy: 0 });
        }
      dots = next;
      draw();
    };

    const radius = () => Math.max(1.2, w / 95);

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      const r = radius();
      for (const d of dots) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = () => {
      let moving = false;
      const R = w * 0.22;
      for (const d of dots) {
        if (pointer.active) {
          const dx = d.x - pointer.x;
          const dy = d.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < R && dist > 0.01) {
            const f = (1 - dist / R) * 2.4;
            d.vx += (dx / dist) * f;
            d.vy += (dy / dist) * f;
          }
        }
        d.vx += (d.hx - d.x) * 0.06;
        d.vy += (d.hy - d.y) * 0.06;
        d.vx *= 0.82;
        d.vy *= 0.82;
        d.x += d.vx;
        d.y += d.vy;
        if (Math.abs(d.vx) + Math.abs(d.vy) > 0.02 || Math.abs(d.x - d.hx) + Math.abs(d.y - d.hy) > 0.2) moving = true;
      }
      draw();
      if (moving || pointer.active) raf = requestAnimationFrame(tick);
      else running = false;
    };

    const wake = () => {
      if (reduce || running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = true;
      wake();
    };
    const onLeave = () => {
      pointer.active = false;
      wake();
    };
    const onClick = (e: MouseEvent) => {
      const r = box.getBoundingClientRect();
      const cx = e.clientX - r.left;
      const cy = e.clientY - r.top;
      for (const d of dots) {
        const a = Math.atan2(d.y - cy, d.x - cx);
        const f = 6 + Math.random() * 10;
        d.vx += Math.cos(a) * f;
        d.vy += Math.sin(a) * f;
      }
      wake();
    };

    const ro = new ResizeObserver(build);
    ro.observe(box);
    // Re-read the accent when the theme changes.
    const mo = new MutationObserver(build);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    box.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
      box.removeEventListener("click", onClick);
    };
  }, [reduce]);

  return (
    <div ref={wrap} data-sketch="canvas · dot mark" className={cn(tile, "aspect-square cursor-crosshair touch-none select-none")}>
      <canvas ref={canvas} className="absolute inset-0 size-full" role="img" aria-label="The nb mark drawn in dots. Point at it to scatter them." />
    </div>
  );
}

/* ------------------------------------- a stack of polaroids to flick */

const SWIPE = 70;
const FAN = [0, -9, 8];

/** A tilt per render that stays the same between visits. */
function tiltOf(slug: string) {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 100) / 100) * 10 - 5;
}

/**
 * Prints of my renders in a loose pile. Drag or swipe the top one away
 * (or tap it, or use the arrow keys) and it goes to the bottom of the pile.
 */
export function PolaroidTile({ renders }: { renders: Render[] }) {
  const [top, setTop] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const n = renders.length;
  const pile = [0, 1, 2].map((k) => ({ k, r: renders[(((top + k) % n) + n) % n] }));
  const current = pile[0].r;

  /** `fling` is the direction the top print leaves in: 1 right, -1 left, 0 just fades. */
  const flick = (step: number, fling: number) => {
    setDir(fling);
    setTop((t) => t + step);
  };

  return (
    <div
      className={cn(tile, "dot-grid grid aspect-square place-items-center outline-offset-4 select-none")}
      tabIndex={0}
      role="group"
      aria-roledescription="photo pile"
      aria-label={`Prints of my renders. Showing “${current.title}”. Swipe, tap or use the arrow keys for the next one.`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          flick(1, 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          flick(-1, 0);
        }
      }}
    >
      <div className="relative aspect-[100/118] w-[58%]">
        <AnimatePresence initial={false} custom={dir}>
          {pile
            .slice()
            .reverse()
            .map(({ k, r }) => (
              <Print key={r.slug} render={r} depth={k} reduce={!!reduce} onFlick={flick} />
            ))}
        </AnimatePresence>
      </div>
      <p className="sr-only" aria-live="polite">
        {current.title}
      </p>
    </div>
  );
}

function Print({
  render: r,
  depth,
  reduce,
  onFlick,
}: {
  render: Render;
  depth: number;
  reduce: boolean;
  onFlick: (step: number, fling: number) => void;
}) {
  const x = useMotionValue(0);
  const drag = useTransform(x, [-160, 160], [-16, 16]);
  const tilt = tiltOf(r.slug);
  // Prints further down the pile fan out a little, so you can see there are more.
  const fan = useSpring(FAN[depth] ?? 0, { stiffness: 260, damping: 24 });
  useEffect(() => fan.set(FAN[depth] ?? 0), [depth, fan]);
  const rotate = useTransform([drag, fan], ([d, f]: number[]) => d + tilt + f);
  const dragged = useRef(false);
  const isTop = depth === 0;

  return (
    <motion.div
      data-print
      className={cn(
        "absolute inset-0 rounded-[3px] p-[7%] pb-[18%] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.5)]",
        isTop ? "cursor-grab touch-pan-y active:cursor-grabbing" : "pointer-events-none",
      )}
      style={{ x, rotate, zIndex: 10 - depth }}
      initial={reduce ? false : { opacity: 0, scale: 0.9, y: 8 }}
      animate={{
        opacity: 1,
        backgroundColor: ["#f7f5f0", "#e9e5dc", "#dcd6ca"][depth] ?? "#dcd6ca",
        scale: 1 - depth * 0.015,
        y: depth * 4,
        transition: { type: "spring", stiffness: 320, damping: 26 },
      }}
      variants={{
        exit: (fling: number) =>
          reduce || fling === 0
            ? { opacity: 0, scale: 0.9, transition: { duration: 0.2 } }
            : {
                x: fling * 260,
                y: -20,
                opacity: 0,
                rotate: fling * 28,
                transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
              },
      }}
      exit="exit"
      drag={isTop ? "x" : false}
      dragSnapToOrigin
      dragElastic={0.9}
      onDragStart={() => (dragged.current = true)}
      onDragEnd={(_, info) => {
        const d = info.offset.x + info.velocity.x * 0.2;
        if (Math.abs(d) > SWIPE) onFlick(1, d > 0 ? 1 : -1);
        window.setTimeout(() => (dragged.current = false), 0);
      }}
      onTap={() => {
        if (!dragged.current && isTop) onFlick(1, 1);
      }}
      whileHover={isTop && !reduce ? { y: -4, scale: 1.02 } : undefined}
    >
      <span data-sketch="render" className="relative block aspect-square overflow-hidden bg-neutral-800">
        <Image
          src={r.src}
          alt=""
          fill
          draggable={false}
          sizes="200px"
          placeholder="blur"
          blurDataURL={r.blur}
          className="pointer-events-none object-cover"
        />
      </span>
    </motion.div>
  );
}

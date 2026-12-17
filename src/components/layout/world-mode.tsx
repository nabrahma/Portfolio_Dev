"use client";

import { useEffect, useRef } from "react";
import { createStars, DIVE_MS, RISE_MS, type StarMessage } from "./world-stars";

/*
 * # mode, toggled by # in the dock on every page: the site as a lo-fi
 * sketch, to show how it started (the look is in globals.css, the notes in
 * content/thoughts.ts).
 *
 * The jump in: the page dives away while the stars accelerate into
 * hyperspace streaks behind a dark curtain; at the bottom of the dive the
 * page switches to night and flies back in onto the drum (CSS, see
 * globals.css). The jump out runs the same thing in reverse.
 *
 * In the mode: a faint starfield drifts under the graph paper and streaks with your scroll speed (drawn
 * in a worker, off the main thread), and the page leans a few degrees toward
 * the pointer. Nothing runs when the mode is off or the tab is hidden, and
 * the page itself only ever moves by compositor transforms.
 */

const KEY = "world";

type JumpListener = (dir: "in" | "out") => void;
const jumpListeners = new Set<JumpListener>();
let busy = false;

/** A canvas can only be handed to a worker once, so keep one worker per canvas for good. */
const workers = new WeakMap<HTMLCanvasElement, Worker>();

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The element holding main and the footer: the "screen" that tilts and dives. */
const stage = () => document.getElementById("main-content")?.parentElement ?? null;

/** Pins the stage's transform origin to the middle of the viewport. */
function pinOrigin(el: HTMLElement, docTop = el.getBoundingClientRect().top + window.scrollY) {
  el.style.transformOrigin = `50% ${window.scrollY + window.innerHeight / 2 - docTop}px`;
}

export function savedWorld() {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** Jumps into or out of the world. */
export function setWorld(on: boolean) {
  const root = document.documentElement;
  if (on === root.hasAttribute("data-world") || busy) return;
  try {
    sessionStorage.setItem(KEY, on ? "1" : "0");
  } catch {}

  if (reduceMotion()) {
    root.toggleAttribute("data-world", on);
    return;
  }

  busy = true;
  const el = stage();
  if (el) {
    el.style.transform = "";
    pinOrigin(el);
  }
  jumpListeners.forEach((l) => l(on ? "in" : "out"));
  root.setAttribute("data-world-phase", "dive");
  window.setTimeout(() => {
    root.toggleAttribute("data-world", on);
    root.setAttribute("data-world-phase", "rise");
    window.setTimeout(() => {
      root.removeAttribute("data-world-phase");
      busy = false;
    }, RISE_MS);
  }, DIVE_MS);
}

/**
 * The starfield canvas, the horizon glow, the pointer tilt, and a script
 * stand-in for browsers without scroll-driven animations.
 */
export function WorldLayers() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const root = document.documentElement;
    const reduce = reduceMotion();
    const isWorld = () => root.hasAttribute("data-world");
    const size = () => ({ w: window.innerWidth, h: window.innerHeight, dpr: Math.min(1.25, window.devicePixelRatio || 1) });

    /* ------------------------------------------------- the starfield */

    // Preferred: a worker drawing on an OffscreenCanvas. Fallback: the same code here.
    let post: (m: StarMessage) => void;
    let worker: Worker | null = null;
    let localRaf = 0;
    if (workers.has(canvas) || ("transferControlToOffscreen" in canvas && typeof Worker !== "undefined")) {
      worker = workers.get(canvas) ?? null;
      if (!worker) {
        worker = new Worker(new URL("./world-stars.worker.ts", import.meta.url), { type: "module" });
        workers.set(canvas, worker);
        const offscreen = canvas.transferControlToOffscreen();
        const { w, h, dpr } = size();
        worker.postMessage({ type: "init", canvas: offscreen, w, h, dpr, y: window.scrollY, world: isWorld(), reduce } satisfies StarMessage, [offscreen]);
      }
      post = (m) => worker?.postMessage(m);
    } else {
      const ctx = canvas.getContext("2d");
      const stars = ctx ? createStars(canvas, ctx) : null;
      const { w, h, dpr } = size();
      stars?.resize(w, h, dpr);
      stars?.scroll(window.scrollY);
      stars?.setWorld(isWorld());
      let jumping = false;
      const loop = (now: number) => {
        if (!stars) return;
        const more = stars.frame(now);
        if (!more) jumping = false;
        localRaf = (more || isWorld()) && document.visibilityState === "visible" ? requestAnimationFrame(loop) : 0;
      };
      const wake = () => {
        if (!localRaf && !reduce && stars) localRaf = requestAnimationFrame(loop);
      };
      post = (m) => {
        if (!stars) return;
        if (m.type === "resize") {
          stars.resize(m.w, m.h, m.dpr);
          if (reduce) stars.still();
        } else if (m.type === "world") {
          stars.setWorld(m.on);
          if (reduce) stars.still();
          else if (m.on) wake();
        } else if (m.type === "jump") {
          jumping = true;
          stars.jump(m.dir, performance.now());
          wake();
        } else if (m.type === "scroll") {
          stars.scroll(m.y);
          if (isWorld() || jumping) wake();
        } else if (m.type === "visible" && m.on && isWorld()) wake();
      };
      if (reduce) stars?.still();
      else if (isWorld()) wake();
    }

    // During a jump the stars come in front of the page, then go back behind it.
    let zTimer: ReturnType<typeof setTimeout> | undefined;
    const onJump: JumpListener = (dir) => {
      canvas.style.zIndex = "75";
      clearTimeout(zTimer);
      zTimer = setTimeout(() => (canvas.style.zIndex = ""), DIVE_MS + RISE_MS);
      post({ type: "jump", dir });
    };
    jumpListeners.add(onJump);

    /* ----------------------------------------------- the pointer tilt */

    let stageTop = 0;
    let tiltRaf = 0;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const measure = () => {
      const el = stage();
      if (el) stageTop = el.getBoundingClientRect().top + window.scrollY;
    };
    const applyTilt = () => {
      tiltRaf = 0;
      const el = stage();
      if (!el) return;
      if (!isWorld() || root.hasAttribute("data-world-phase")) return;
      tilt.x += (tilt.tx - tilt.x) * 0.08;
      tilt.y += (tilt.ty - tilt.y) * 0.08;
      pinOrigin(el, stageTop);
      el.style.transform = `perspective(1800px) rotateX(${(-tilt.y * 2.4).toFixed(3)}deg) rotateY(${(tilt.x * 3.4).toFixed(3)}deg)`;
      if (Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.002) tiltRaf = requestAnimationFrame(applyTilt);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce || !isWorld()) return;
      tilt.tx = (e.clientX / window.innerWidth) * 2 - 1;
      tilt.ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
    };

    /* ---------------- stand-in for browsers without view() timelines */

    const supported = CSS.supports("animation-timeline: view()");
    let blocks: HTMLElement[] = [];
    let fbFrame = 0;
    const paintBlocks = () => {
      fbFrame = 0;
      const vh = window.innerHeight;
      for (const el of blocks) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) continue;
        const k = Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / ((vh + r.height) / 2)));
        const a = Math.abs(k);
        el.style.transform = `perspective(1000px) translate3d(0, ${k * 8}vh, ${-520 * a * a}px) rotateX(${k * 66}deg) rotateY(${-k * 5}deg)`;
        el.style.opacity = String(Math.max(0, 1 - a ** 3));
      }
    };

    /* --------------------------------------------------------- wiring */

    const onScroll = () => {
      if (!isWorld() && !busy) return;
      post({ type: "scroll", y: window.scrollY });
      if (isWorld() && !reduce) {
        if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
        if (!supported && !fbFrame) fbFrame = requestAnimationFrame(paintBlocks);
      }
    };
    const sync = () => {
      const world = isWorld();
      post({ type: "world", on: world });
      post({ type: "scroll", y: window.scrollY });
      measure();
      if (!world) {
        const el = stage();
        if (el) el.style.transform = "";
      }
      if (!supported && !reduce) {
        for (const el of blocks) {
          el.style.transform = "";
          el.style.opacity = "";
        }
        blocks = world ? Array.from(document.querySelectorAll<HTMLElement>("main > [data-label] > :not(dialog), main > :not([data-label], dialog), footer > *")) : [];
        if (world) paintBlocks();
      }
    };
    const onResize = () => {
      const { w, h, dpr } = size();
      post({ type: "resize", w, h, dpr });
      measure();
    };
    const onVisible = () => post({ type: "visible", on: document.visibilityState === "visible" });

    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["data-world"] });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    sync();

    return () => {
      jumpListeners.delete(onJump);
      clearTimeout(zTimer);
      mo.disconnect();
      cancelAnimationFrame(localRaf);
      cancelAnimationFrame(tiltRaf);
      cancelAnimationFrame(fbFrame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="world-stars" />
      <div aria-hidden="true" className="world-scan" />
      <div aria-hidden="true" className="world-horizon" />
    </>
  );
}

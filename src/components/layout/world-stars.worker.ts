/// <reference lib="webworker" />
/**
 * Draws the world-mode starfield on an OffscreenCanvas, off the main
 * thread, so the page's own thread spends nothing on it while you scroll.
 */
import { createStars, type StarMessage } from "./world-stars";

type Stars = ReturnType<typeof createStars>;

const scope = self as unknown as DedicatedWorkerGlobalScope;
const nextFrame = (cb: (now: number) => void) =>
  typeof scope.requestAnimationFrame === "function" ? scope.requestAnimationFrame(cb) : scope.setTimeout(() => cb(performance.now()), 16);

let stars: Stars | null = null;
let running = false;
let visible = true;
let world = false;
let jumping = false;
let reduce = false;

function loop(now: number) {
  if (!stars) return;
  const more = stars.frame(now);
  if (!more) jumping = false;
  if ((more || world) && visible) nextFrame(loop);
  else running = false;
}

function wake() {
  if (running || !stars || !visible || reduce) return;
  running = true;
  nextFrame(loop);
}

scope.onmessage = (e: MessageEvent<StarMessage>) => {
  const m = e.data;
  if (m.type === "init") {
    const ctx = m.canvas.getContext("2d");
    if (!ctx) return;
    stars = createStars(m.canvas, ctx);
    stars.resize(m.w, m.h, m.dpr);
    stars.scroll(m.y);
    world = m.world;
    reduce = m.reduce;
    stars.setWorld(world);
    if (reduce) stars.still();
    else if (world) wake();
    return;
  }
  if (!stars) return;
  if (m.type === "resize") {
    stars.resize(m.w, m.h, m.dpr);
    if (reduce) stars.still();
  } else if (m.type === "world") {
    world = m.on;
    stars.setWorld(m.on);
    if (reduce) stars.still();
    else if (m.on) wake();
  } else if (m.type === "jump") {
    jumping = true;
    stars.jump(m.dir, performance.now());
    wake();
  } else if (m.type === "scroll") {
    stars.scroll(m.y);
    if (world || jumping) wake();
  } else if (m.type === "visible") {
    visible = m.on;
    if (visible && (world || jumping)) wake();
  }
};

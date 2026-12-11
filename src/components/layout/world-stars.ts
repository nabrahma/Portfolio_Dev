/**
 * The world-mode starfield: stars flying out of the screen, streaking with
 * scroll speed, a slow orbit ring, and hyperspace bursts for the jump in
 * and out. Pure drawing code with no DOM, so it can run in a worker on an
 * OffscreenCanvas (the usual case) or on the main thread as a fallback.
 */

export const DIVE_MS = 420;
export const RISE_MS = 1150;

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Star = { x: number; y: number; z: number; tint: number };
type Jump = "idle" | "in" | "out";

const TINTS = ["255,255,255", "255,236,210", "205,222,255", "255,214,190"];
const BANDS = 4;
const COUNT = 240;

export function createStars(canvas: HTMLCanvasElement | OffscreenCanvas, ctx: Ctx2D) {
  const stars: Star[] = Array.from({ length: COUNT }, () => ({
    x: (Math.random() * 2 - 1) * 1.6,
    y: (Math.random() * 2 - 1) * 1.6,
    z: Math.random(),
    tint: Math.floor(Math.random() * TINTS.length),
  }));
  const paths = TINTS.map(() => Array.from({ length: BANDS }, () => new Path2D()));

  let w = 1;
  let h = 1;
  let dpr = 1;
  let world = false;
  let jump: Jump = "idle";
  let jumpAt = 0;
  let speed = 0.05;
  let scrollY = 0;
  let lastY = 0;
  let scrollV = 0;
  let ring = 0;
  let last = 0;
  let skip = false;

  return {
    resize(width: number, height: number, ratio: number) {
      w = width;
      h = height;
      dpr = ratio;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    },
    setWorld(on: boolean) {
      world = on;
    },
    jump(dir: "in" | "out", now: number) {
      jump = dir;
      jumpAt = now;
    },
    scroll(y: number) {
      scrollY = y;
    },
    /** Draws one frame. Returns false once there is nothing left to animate. */
    frame(now: number) {
      // Cruising with nothing moving, half rate is plenty.
      skip = !skip;
      if (skip && jump === "idle" && Math.abs(scrollV) < 40 && scrollY === lastY) return true;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const t = (now - jumpAt) / 1000;

      let target = 0.05 + Math.min(1.2, Math.abs(scrollV) * 0.0009);
      let curtain = 0;
      let flash = 0;
      if (jump !== "idle") {
        const dive = DIVE_MS / 1000;
        const total = (DIVE_MS + RISE_MS) / 1000;
        const dir = jump === "in" ? 1 : -1;
        if (t < dive) {
          target = dir * (0.05 + (t / dive) ** 2 * 3.2);
          curtain = t / dive;
        } else if (t < total) {
          const k = (t - dive) / (total - dive);
          target = dir * (3.2 * (1 - k) ** 3 + 0.05);
          curtain = Math.max(0, 1 - k * 1.6);
          flash = Math.max(0, 1 - (t - dive) / 0.25);
        } else jump = "idle";
      }
      speed += (target - speed) * Math.min(1, dt * (jump === "idle" ? 3 : 14));

      const dy = scrollY - lastY;
      lastY = scrollY;
      scrollV += (dy / Math.max(dt, 1e-3) - scrollV) * Math.min(1, dt * 8);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const showing = jump !== "idle" || world;
      if (!showing) return false;
      ctx.lineCap = "round";
      if (curtain > 0) {
        ctx.fillStyle = `rgba(5,5,8,${Math.min(1, curtain)})`;
        ctx.fillRect(0, 0, w, h);
      }

      const cx = w / 2;
      const cy = h / 2;
      const f = Math.max(w, h) * 0.275;

      // The orbit ring: a tilted ellipse of dots turning slowly behind everything.
      if (world && jump === "idle") {
        ring += dt * 0.05;
        const back = new Path2D();
        const front = new Path2D();
        for (let i = 0; i < 90; i++) {
          const a = ring + (i / 90) * Math.PI * 2;
          const s = Math.sin(a);
          const size = 1 + (s + 1) * 0.7;
          (s > 0 ? front : back).rect(Math.round((cx + Math.cos(a) * w * 0.62) / 3) * 3, Math.round((cy + h * 0.18 + s * h * 0.2) / 3) * 3, Math.round(size), Math.round(size));
        }
        ctx.fillStyle = "rgba(255,190,150,0.08)";
        ctx.fill(back);
        ctx.fillStyle = "rgba(255,190,150,0.2)";
        ctx.fill(front);
      }

      // Stars, batched into one path per colour and brightness. At rest they are
      // square pixels on a 3px grid; moving, they stretch into streaks.
      const pixel = Math.abs(speed) < 0.3 && Math.abs(dy) < 1.5;
      for (let tnt = 0; tnt < TINTS.length; tnt++) for (let b = 0; b < BANDS; b++) paths[tnt][b] = new Path2D();
      for (const s of stars) {
        const pz = s.z;
        s.z -= speed * dt;
        s.y -= (dy / h) * (1 - s.z) * 0.6;
        if (s.z <= 0.01 || s.z > 1) {
          s.z = s.z <= 0.01 ? 1 : 0.02;
          s.x = (Math.random() * 2 - 1) * 1.6;
          s.y = (Math.random() * 2 - 1) * 1.6;
          continue;
        }
        if (s.y < -1.8) s.y += 3.6;
        else if (s.y > 1.8) s.y -= 3.6;
        const sx = cx + (s.x / s.z) * f;
        const sy = cy + (s.y / s.z) * f;
        if (sx < -50 || sx > w + 50 || sy < -50 || sy > h + 50) continue;
        const near = 1 - s.z;
        if (near < 0.03) continue;
        // A trail back to where the star just was, plus the scroll's motion blur.
        const path = paths[s.tint][Math.min(BANDS - 1, Math.floor(near * BANDS))];
        if (pixel) {
          const size = near > 0.7 ? 3 : 2;
          path.rect(Math.round(sx / 3) * 3, Math.round(sy / 3) * 3, size, size);
        } else {
          const tz = Math.min(1, pz + Math.abs(speed) * 0.06);
          path.moveTo(cx + (s.x / tz) * f, cy + (s.y / tz) * f + dy * near * 0.9);
          path.lineTo(sx + 0.01, sy);
        }
      }
      for (let tnt = 0; tnt < TINTS.length; tnt++)
        for (let b = 0; b < BANDS; b++) {
          const k = (b + 0.5) / BANDS;
          const color = `rgba(${TINTS[tnt]},${Math.min(1, k * 1.4) * (pixel ? 0.8 : 1)})`;
          if (pixel) {
            ctx.fillStyle = color;
            ctx.fill(paths[tnt][b]);
          } else {
            ctx.strokeStyle = color;
            ctx.lineWidth = 0.6 + k * 1.6;
            ctx.stroke(paths[tnt][b]);
          }
        }

      if (flash > 0) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7);
        g.addColorStop(0, `rgba(255,236,214,${flash * 0.55})`);
        g.addColorStop(1, "rgba(255,236,214,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      return true;
    },
    /** A still field for reduced motion. */
    still() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!world) return;
      for (const s of stars) {
        ctx.fillStyle = `rgba(${TINTS[s.tint]},${1 - s.z})`;
        ctx.fillRect(w / 2 + (s.x / (s.z + 0.3)) * w * 0.3, h / 2 + (s.y / (s.z + 0.3)) * h * 0.3, 1.5, 1.5);
      }
    },
  };
}

export type StarMessage =
  | { type: "init"; canvas: OffscreenCanvas; w: number; h: number; dpr: number; y: number; world: boolean; reduce: boolean }
  | { type: "resize"; w: number; h: number; dpr: number }
  | { type: "world"; on: boolean }
  | { type: "jump"; dir: "in" | "out" }
  | { type: "scroll"; y: number }
  | { type: "visible"; on: boolean };

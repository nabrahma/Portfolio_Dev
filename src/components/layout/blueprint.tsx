"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { thoughts } from "@/content/thoughts";

/*
 * The instruments of # mode, the lo-fi sketch of the site: the curved
 * edges of the screen, fades at the top and bottom, a ruler that scrolls
 * with the page, an inspector that outlines whatever you point at, sheet
 * readouts in the corners, and a sticky note beside each section saying
 * why it is the way it is (content/thoughts.ts). Mounted only while the
 * mode is on; everything updates by writing to the DOM inside
 * requestAnimationFrame, so React never re-renders on scroll or pointer
 * moves.
 */

/** One CSS rule per note, keyed by the section's data-label (see globals.css for the sticky-note look). */
const NOTES_CSS = Object.entries(thoughts)
  .map(([label, note]) => `html[data-world] main > [data-label=${JSON.stringify(label)}]::after{content:${JSON.stringify(note)}}`)
  .join("\n");

function subscribe(cb: () => void) {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-world"] });
  return () => o.disconnect();
}

export function Blueprint() {
  const on = useSyncExternalStore(
    subscribe,
    () => document.documentElement.hasAttribute("data-world"),
    () => false,
  );
  return on ? <Instruments /> : null;
}

const PICK = "a, button, img, canvas, svg, h1, h2, h3, p, li, label, figure, dd, dt, [data-label] > *";

/** Which sheet of the drawing set this page is. */
function sheetOf(path: string) {
  if (path === "/") return "01 · HOME";
  if (path === "/projects") return "02 · PROJECTS";
  if (path.startsWith("/projects/")) return `03 · PROJECTS / ${path.split("/")[2]?.toUpperCase()}`;
  if (path === "/art") return "04 · 3D ART";
  if (path === "/playground") return "05 · PLAYGROUND";
  return "00 · LOST";
}

/** A readable name for the font an element is set in. */
function fontName(family: string) {
  const f = family.toLowerCase();
  if (f.includes("architects")) return "Architects Daughter";
  if (f.includes("departure")) return "Departure Mono";
  if (f.includes("mono")) return "Geist Mono";
  if (f.includes("geist")) return "Geist";
  return family.split(",")[0].replace(/["']/g, "").trim();
}

function toHex(rgb: string) {
  if (!rgb.startsWith("rgb")) return rgb.length > 18 ? `${rgb.slice(0, 18)}…` : rgb;
  const m = rgb.match(/\d+(\.\d+)?/g);
  if (!m || m.length < 3) return rgb;
  return `#${m
    .slice(0, 3)
    .map((n) => Math.round(Number(n)).toString(16).padStart(2, "0"))
    .join("")}`;
}

function Instruments() {
  const sheet = sheetOf(usePathname());
  const rulerRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLElement>(null);
  const specRef = useRef<HTMLElement>(null);
  const xyRef = useRef<HTMLSpanElement>(null);
  const rev = new Date().toLocaleString("en-GB", { month: "short", year: "numeric" }).toUpperCase();

  useEffect(() => {
    const ruler = rulerRef.current;
    const mark = markRef.current;
    const box = boxRef.current;
    const tag = tagRef.current;
    const xy = xyRef.current;
    const spec = specRef.current;
    if (!ruler || !mark || !box || !tag || !xy || !spec) return;

    /* The ruler: one label every 100px of the page. */
    const build = () => {
      const height = document.documentElement.scrollHeight;
      ruler.style.height = `${height}px`;
      const labels: string[] = [];
      for (let y = 100; y < height; y += 100) labels.push(`<span style="top:${y}px">${y}</span>`);
      ruler.innerHTML = labels.join("");
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(document.body);

    /* The inspector: outlines the nearest meaningful element under the pointer. */
    let px = -1;
    let py = -1;
    let target: Element | null = null;
    let described: Element | null = null;
    const inspect = () => {
      if (px < 0) return;
      const hit = document.elementFromPoint(px, py);
      const inPage = hit?.closest("main, footer");
      target = inPage ? hit!.closest(PICK) : null;
      if (!target || target === inPage) {
        box.style.opacity = "0";
        return;
      }
      const r = target.getBoundingClientRect();
      const el = target as HTMLElement;
      const w = Math.round(el.offsetWidth || r.width);
      const h = Math.round(el.offsetHeight || r.height);
      const text = (el.getAttribute("aria-label") || el.getAttribute("alt") || el.textContent || "").trim().replace(/\s+/g, " ");
      box.style.opacity = "1";
      box.style.transform = `translate3d(${r.left}px, ${r.top}px, 0)`;
      box.style.width = `${r.width}px`;
      box.style.height = `${r.height}px`;
      tag.textContent = `${target.tagName.toLowerCase()}${text ? ` "${text.length > 26 ? `${text.slice(0, 26)}…` : text}"` : ""} · ${w} × ${h}`;
      // Font and colour only change with the element, so read styles once per element.
      if (target !== described) {
        described = target;
        const cs = getComputedStyle(el);
        const color = toHex(cs.color);
        spec.textContent = `${fontName(cs.fontFamily)} ${Math.round(parseFloat(cs.fontSize))}px / ${cs.fontWeight} · ${color}`;
        spec.style.setProperty("--swatch", color);
      }
    };

    let frame = 0;
    const tick = () => {
      frame = 0;
      const y = window.scrollY;
      ruler.style.transform = `translate3d(0, ${-y}px, 0)`;
      mark.textContent = String(Math.round(y + window.innerHeight / 2));
      if (px >= 0) xy.textContent = `X ${String(Math.round(px)).padStart(4, "0")}  Y ${String(Math.round(py + y)).padStart(4, "0")}`;
      inspect();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      schedule();
    };
    const onLeave = () => {
      px = -1;
      box.style.opacity = "0";
    };
    tick();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className="blueprint">
      <style>{NOTES_CSS}</style>
      <svg className="blueprint-rails" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M15.5 0C13.6 38 13.2 70 7 100" />
        <path d="M17.6 0C16 42 15.5 74 10.5 100" />
        <path d="M84.5 0C86.4 38 86.8 70 93 100" />
        <path d="M82.4 0C84 42 84.5 74 89.5 100" />
      </svg>
      <div className="blueprint-dof blueprint-dof-top" />
      <div className="blueprint-dof blueprint-dof-bottom" />

      <div className="blueprint-ruler">
        <div ref={rulerRef} className="blueprint-ruler-track" />
        <span ref={markRef} className="blueprint-ruler-mark" />
      </div>

      <div ref={boxRef} className="blueprint-box">
        <span className="blueprint-tag">
          <b ref={tagRef} />
          <i ref={specRef} />
        </span>
      </div>

      <span className="blueprint-corner left-5 top-4">NB / PORTFOLIO — LO-FI SKETCH, HOW IT STARTED — SHEET {sheet}</span>
      <span ref={xyRef} className="blueprint-corner bottom-4 left-5">X 0000  Y 0000</span>
      <span className="blueprint-corner right-5 bottom-4">
        REV {rev} — PRESS <b className="blueprint-key">#</b> FOR THE FINAL
      </span>
    </div>
  );
}

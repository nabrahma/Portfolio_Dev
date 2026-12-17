"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { loadEngine, mountInTurn } from "./load";
import type { WorldApi } from "./world/engine";
import type { WorldId } from "./world/scene";
import { cn } from "@/lib/utils";

const LABELS: Record<WorldId, string> = {
  junction: "A small railway station on a floating island, with a person in an orange hoodie. Click to send them somewhere.",
  garden: "A fenced garden with a tree, a pond and a black cat. Click the grass to plant something.",
  pond: "A still pond with a jetty and a rowing boat. Click the water.",
  camp: "A campfire in a clearing among pines, with a tent. Click to stoke the fire.",
};

/**
 * One pixel island. It is built when it comes within half a screen of the
 * viewport (one island at a time, in idle time), runs only while it is
 * actually on screen and the tab is visible, and is lit by the viewer's
 * own clock.
 */
export function PixelWorld({ world, className }: { world: WorldId; className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"idle" | "ready" | "failed">("idle");
  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    let api: WorldApi | null = null;
    let requested = false;
    let cancelled = false;
    let onScreen = false;

    // In # mode the island is drawn as a wireframe placeholder, so it stops rendering.
    const sketching = () => document.documentElement.hasAttribute("data-world");
    const sync = () => {
      if (!api) return;
      if (onScreen && document.visibilityState === "visible" && !sketching()) api.start();
      else api.stop();
    };
    const mode = new MutationObserver(sync);
    mode.observe(document.documentElement, { attributes: true, attributeFilter: ["data-world"] });

    const build = () => {
      requested = true;
      mountInTurn(async () => {
        const { mountWorld } = await loadEngine();
        if (cancelled) return;
        const next = mountWorld(host, canvas, { world, reducedMotion: reduce });
        await next.ready;
        if (cancelled) return next.dispose();
        api = next;
        setStatus("ready");
        sync();
      }).catch((error) => {
        console.warn("[playground] WebGL unavailable:", error);
        if (!cancelled) setStatus("failed");
      });
    };

    // Build a little before it's needed; run only while it's really visible.
    const near = new IntersectionObserver(([e]) => e.isIntersecting && !requested && build(), { rootMargin: "50% 0px" });
    const seen = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    near.observe(host);
    seen.observe(host);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelled = true;
      near.disconnect();
      seen.disconnect();
      mode.disconnect();
      document.removeEventListener("visibilitychange", sync);
      api?.dispose();
    };
  }, [world, reduce]);

  return (
    <div ref={hostRef} data-sketch="3D island · three.js" className={cn("relative isolate touch-pan-y overflow-hidden bg-[#10131a] select-none", className)}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={LABELS[world]}
        className={cn(
          "absolute top-0 left-0 block [image-rendering:pixelated] transition-opacity duration-700",
          status === "ready" ? "opacity-100" : "opacity-0",
        )}
      />
      {status !== "ready" ? (
        <div className="absolute inset-0 grid place-items-center font-pixel text-xs text-white/45">
          {status === "failed" ? "needs WebGL" : <span className="animate-pulse">loading…</span>}
        </div>
      ) : null}
    </div>
  );
}

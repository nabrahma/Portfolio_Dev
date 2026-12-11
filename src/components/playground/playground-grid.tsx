"use client";

import { useEffect } from "react";
import { preloadEngine } from "./load";
import { PixelWorld } from "./pixel-world";
import type { WorldId } from "./world/scene";
import { cn } from "@/lib/utils";

const WORLDS: WorldId[] = ["junction", "garden", "pond", "camp"];

/** The four islands, two by two. Fetches the engine in idle time so they open without a wait. */
export function PlaygroundGrid({ className, label }: { className?: string; label?: string }) {
  useEffect(preloadEngine, []);
  return (
    <ul data-label={label} className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {WORLDS.map((w) => (
        <li key={w} className="rounded-2xl border border-border bg-card p-1 transition-colors hover:border-foreground/20">
          <PixelWorld world={w} className="aspect-[4/3] rounded-xl" />
        </li>
      ))}
    </ul>
  );
}

import { GAP, MARK_H, MARK_W, modulePath, modules, roundStroke } from "@/components/ui/mark";
import { cn } from "@/lib/utils";

/**
 * The mark beside the name. Point at it and the pieces come alive: the
 * arch rocks open, the stem stretches, the circle hops. Pure CSS.
 */
const hover: Record<string, string> = {
  "quarter-left": "group-hover/mark:-rotate-[14deg]",
  "quarter-right": "group-hover/mark:rotate-[14deg]",
  stem: "group-hover/mark:scale-y-[1.08]",
  circle: "group-hover/mark:animate-[mark-hop_700ms_var(--ease-out-soft)_infinite]",
};

const origin: Record<string, (col: number, row: number) => string> = {
  "quarter-left": (c, r) => `${c * (1 + GAP) + 1}px ${r * (1 + GAP) + 1}px`,
  "quarter-right": (c, r) => `${c * (1 + GAP)}px ${r * (1 + GAP) + 1}px`,
  stem: (c) => `${c * (1 + GAP) + 0.5}px ${MARK_H}px`,
  circle: (c, r) => `${c * (1 + GAP) + 0.5}px ${r * (1 + GAP) + 1}px`,
};

export function Monogram({ className }: { className?: string }) {
  return (
    <span className={cn("group/mark inline-flex cursor-default items-center text-foreground", className)}>
      <svg viewBox={`-0.2 -0.4 ${MARK_W + 0.4} ${MARK_H + 0.6}`} className="h-full w-auto overflow-visible" role="img" aria-label="nb" fill="currentColor">
        {modules.map((m) => (
          <path
            key={m.kind}
            d={modulePath(m)}
            {...roundStroke}
            className={cn("transition-transform duration-500 ease-(--ease-out-soft) motion-reduce:transition-none", hover[m.kind])}
            style={{ transformOrigin: origin[m.kind](m.col, m.row), transformBox: "view-box" }}
          />
        ))}
      </svg>
    </span>
  );
}

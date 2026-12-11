/**
 * The "nb" mark, assembled from four geometric modules on a 4 × 2 grid:
 *
 *    .  .  ▮  .        n = two quarter-discs leaning together (an arch
 *    ◢  ◣  ▮  ●            with a slit down the middle)
 *                      b = a tall stem with a round bowl beside it
 *
 * Every module is drawn inset by a small radius and then stroked by the
 * same amount with round joins, which rounds every corner equally.
 * It draws in currentColor: black on the light theme, white on dark.
 */

export type ModuleKind = "quarter-left" | "quarter-right" | "stem" | "circle";
export type Module = { kind: ModuleKind; col: number; row: number };

export const GAP = 0.1; // space between modules
export const ROUND = 0.05; // corner radius on every module

export const modules: Module[] = [
  { kind: "quarter-left", col: 0, row: 1 },
  { kind: "quarter-right", col: 1, row: 1 },
  { kind: "stem", col: 2, row: 0 },
  { kind: "circle", col: 3, row: 1 },
];

export const MARK_W = 4 + 3 * GAP;
export const MARK_H = 2 + GAP;

/** Geometry of one module, already inset by ROUND. */
export function modulePath({ kind, col, row }: Module): string {
  const x = col * (1 + GAP) + ROUND;
  const y = row * (1 + GAP) + ROUND;
  const s = 1 - 2 * ROUND;
  const h = s / 2;
  switch (kind) {
    case "quarter-left": // quarter-disc, centre at its bottom-right corner
      return `M${x} ${y + s}A${s} ${s} 0 0 1 ${x + s} ${y}V${y + s}Z`;
    case "quarter-right": // mirror: centre at its bottom-left corner
      return `M${x} ${y}A${s} ${s} 0 0 1 ${x + s} ${y + s}H${x}Z`;
    case "circle":
      return `M${x} ${y + h}A${h} ${h} 0 1 1 ${x + s} ${y + h}A${h} ${h} 0 1 1 ${x} ${y + h}Z`;
    case "stem": // two cells tall, gap included
      return `M${x} ${y}H${x + s}V${y + s + 1 + GAP}H${x}Z`;
  }
}

export const markPath = modules.map(modulePath).join("");

/** Shared stroke props that round every corner by ROUND. */
export const roundStroke = { stroke: "currentColor", strokeWidth: ROUND * 2, strokeLinejoin: "round" as const };

export function Mark({ className, title = "nb" }: { className?: string; title?: string }) {
  return (
    <svg viewBox={`0 0 ${MARK_W} ${MARK_H}`} className={className} role="img" aria-label={title} fill="currentColor">
      <path d={markPath} {...roundStroke} />
    </svg>
  );
}

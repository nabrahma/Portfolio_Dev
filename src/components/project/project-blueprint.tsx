import type { ReactNode } from "react";

/*
 * Technical line drawings of each project, shown in place of the
 * screenshots in world (#) mode. Solid strokes draw themselves in
 * (pathLength=1 + a dash animation in globals.css); dashed construction
 * lines, nodes and dimension marks fade in behind them.
 */

const Guide = ({ d }: { d: string }) => <path d={d} className="bp-guide" />;
const Line = ({ d }: { d: string }) => <path d={d} pathLength={1} className="bp-line" />;
const Node = ({ x, y, r = 1.3 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} className="bp-node" />;
/** A dimension line with end ticks, like on a drawing. */
const Dim = ({ x1, x2, y }: { x1: number; x2: number; y: number }) => (
  <path d={`M${x1} ${y}H${x2}M${x1} ${y - 2.5}v5M${x2} ${y - 2.5}v5`} className="bp-dim" />
);

const DRAWINGS: Record<string, ReactNode> = {
  // Lathe: one file goes through the chuck and comes out as another.
  lathe: (
    <>
      <Guide d="M10 46H190M100 6V86" />
      <Line d="M28 18h28l10 10v42H28Z M56 18v10h10" />
      <Line d="M34 36h20M34 44h24M34 52h18M34 60h22" />
      <Line d="M134 18h38v52h-38Z" />
      <Line d="M140 30h26M140 38h20M140 46h26M140 54h14" />
      <circle cx={100} cy={46} r={16} pathLength={1} className="bp-line" />
      <circle cx={100} cy={46} r={6} pathLength={1} className="bp-line" />
      <Line d="M100 30v10M100 52v10M84 46h10M106 46h10" />
      <Line d="M70 46h8M78 42l4 4-4 4M122 46h8M128 42l4 4-4 4" />
      <Node x={100} y={46} />
      <Node x={66} y={18} />
      <Node x={134} y={18} />
      <Dim x1={28} x2={66} y={82} />
      <Dim x1={134} x2={172} y={82} />
    </>
  ),
  // ShortCircuit: candles, a moving average, and a breaker in the circuit.
  shortcircuit: (
    <>
      <Guide d="M24 12V78H176M24 30H176M24 54H176" />
      {[
        [36, 58, 66, 50, 70],
        [48, 52, 60, 46, 64],
        [60, 48, 56, 42, 60],
        [72, 50, 54, 46, 58],
        [84, 40, 50, 36, 54],
        [96, 34, 42, 30, 46],
        [108, 38, 44, 34, 48],
        [120, 28, 38, 24, 40],
        [132, 22, 30, 18, 34],
      ].map(([x, top, bottom, hi, lo]) => (
        <Line key={x} d={`M${x - 3} ${top}h6v${bottom - top}h-6Z M${x} ${hi}V${top} M${x} ${bottom}V${lo}`} />
      ))}
      <Line d="M30 64C50 60 60 54 80 48S118 34 140 24" />
      <Line d="M140 24h12v-8h12M164 16l6 6M170 16v14h6" />
      <Node x={140} y={24} />
      <Node x={164} y={16} />
      <Node x={176} y={30} r={2} />
      <Dim x1={36} x2={132} y={86} />
    </>
  ),
  // Burrow: a disk platter, its spindle, and the read arm digging in.
  burrow: (
    <>
      <Guide d="M20 48H180M84 6V90" />
      <circle cx={84} cy={48} r={34} pathLength={1} className="bp-line" />
      <circle cx={84} cy={48} r={24} className="bp-guide" />
      <circle cx={84} cy={48} r={14} pathLength={1} className="bp-line" />
      <circle cx={84} cy={48} r={4} pathLength={1} className="bp-line" />
      <Line d="M150 18l-44 26" />
      <Line d="M146 12l10 10M144 14a8 8 0 1 0 12 10" />
      <Line d="M106 44l-4 6 6 -2Z" />
      <Node x={150} y={18} r={2} />
      <Node x={84} y={48} />
      <Line d="M168 60v18h-24v-18Z M150 66h12M150 72h8" />
      <Dim x1={50} x2={118} y={88} />
    </>
  ),
  // Presently: a phone, the day's grid, and one class ticked off.
  presently: (
    <>
      <Guide d="M100 2V92M40 47H160" />
      <Line d="M80 6h40a6 6 0 0 1 6 6v70a6 6 0 0 1-6 6H80a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6Z" />
      <Line d="M94 11h12" />
      <Line d="M80 22h40" />
      {[0, 1, 2, 3].flatMap((r) =>
        [0, 1, 2].map((c) => <rect key={`${r}-${c}`} x={81 + c * 13} y={28 + r * 13} width={10} height={10} pathLength={1} className="bp-line" />),
      )}
      <Line d="M97 46l3 3 6-7" />
      <Line d="M138 30h22M138 38h16M138 46h20" />
      <Node x={126} y={30} />
      <Guide d="M126 30H136" />
      <Dim x1={74} x2={126} y={92} />
    </>
  ),
  // Focus Forest: a tree grown from circles, inside the timer's arc.
  "focus-forest": (
    <>
      <Guide d="M100 4V92M30 50H170" />
      <circle cx={100} cy={48} r={38} className="bp-guide" />
      <path d="M100 10a38 38 0 1 1 -33 19" pathLength={1} className="bp-line" />
      <circle cx={100} cy={38} r={14} pathLength={1} className="bp-line" />
      <circle cx={89} cy={50} r={10} pathLength={1} className="bp-line" />
      <circle cx={111} cy={50} r={10} pathLength={1} className="bp-line" />
      <Line d="M97 58v18h6V58M88 76h24" />
      <Node x={100} y={10} r={2} />
      <Node x={100} y={38} />
      <Dim x1={62} x2={138} y={90} />
    </>
  ),
};

export function ProjectBlueprint({ slug }: { slug: string }) {
  const drawing = DRAWINGS[slug];
  if (!drawing) return null;
  return (
    <svg data-blueprint viewBox="0 0 200 95" preserveAspectRatio="xMidYMid meet" aria-hidden="true" className="absolute inset-0 hidden size-full">
      {drawing}
    </svg>
  );
}

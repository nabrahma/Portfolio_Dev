"use client";

import { useId, useState } from "react";

/**
 * Presently's maths, live. The same integer formulas the app uses:
 *   can miss    = floor((P·100 − target·T) / target)
 *   must attend = ceil((target·T − P·100) / (100 − target))
 */
export function attendanceVerdict(attended: number, held: number, target: number) {
  const P = Math.max(0, Math.floor(attended));
  const T = Math.max(P, Math.floor(held));
  const tgt = Math.min(99, Math.max(1, Math.floor(target)));
  if (T === 0) return { kind: "empty" as const, pct: 0, n: 0 };
  const pct = Math.round((P / T) * 1000) / 10;
  if (P * 100 >= tgt * T) return { kind: "miss" as const, pct, n: Math.floor((P * 100 - tgt * T) / tgt) };
  return { kind: "attend" as const, pct, n: Math.ceil((tgt * T - P * 100) / (100 - tgt)) };
}

export function AttendanceDemo() {
  const id = useId();
  const [attended, setAttended] = useState(10);
  const [held, setHeld] = useState(16);
  const [target, setTarget] = useState(80);
  const v = attendanceVerdict(attended, held, target);

  const field = (label: string, value: number, set: (n: number) => void, max: number, suffix?: string) => (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="flex items-center rounded-lg border border-border bg-background focus-within:border-foreground/30">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          value={value}
          onChange={(e) => set(Math.min(max, Math.max(0, Number(e.target.value) || 0)))}
          className="w-full bg-transparent px-2.5 py-1.5 font-pixel text-base tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        {suffix ? <span className="pr-2.5 text-sm text-muted-foreground">{suffix}</span> : null}
      </span>
    </label>
  );

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">Can I skip the next class?</p>
        <p className="mt-1 text-xl font-medium tracking-tight text-foreground" aria-live="polite" id={`${id}-verdict`}>
          {v.kind === "empty" ? (
            "Enter some classes."
          ) : v.kind === "miss" ? (
            v.n === 0 ? (
              <>Exactly on the line. <span className="text-muted-foreground">Don&apos;t.</span></>
            ) : (
              <>Miss your next {v.n}. <span className="text-muted-foreground">Still on target.</span></>
            )
          ) : (
            <>Attend your next {v.n}. <span className="text-muted-foreground">Then you&apos;re back.</span></>
          )}
        </p>
        {v.kind !== "empty" ? <p className="mt-1 font-pixel text-xs text-muted-foreground">at {v.pct}% now</p> : null}
      </div>
      <div className="grid shrink-0 grid-cols-3 gap-2 sm:w-64" aria-describedby={`${id}-verdict`}>
        {field("Attended", attended, setAttended, 999)}
        {field("Held", held, setHeld, 999)}
        {field("Target", target, setTarget, 99, "%")}
      </div>
    </div>
  );
}

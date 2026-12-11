import type { ContributionDay } from "@/lib/github";

const CELL = 10;
const GAP = 3;
const STEP = CELL + GAP;
const TOP = 16; // room for month labels
const LEFT = 26; // room for weekday labels

const FILL = [
  "var(--muted)",
  "color-mix(in oklab, var(--accent) 30%, var(--muted))",
  "color-mix(in oklab, var(--accent) 55%, var(--muted))",
  "color-mix(in oklab, var(--accent) 78%, var(--muted))",
  "var(--accent)",
];

const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/**
 * GitHub-style calendar as one static SVG: no client JavaScript.
 * On narrow screens it scrolls sideways and starts at the most recent week.
 */
export function ContributionGraph({ days }: { days: ContributionDay[] }) {
  if (!days.length) return null;

  const firstWeekday = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const cells = days.map((d, i) => {
    const slot = i + firstWeekday;
    return { ...d, col: Math.floor(slot / 7), row: slot % 7 };
  });
  const weeks = cells[cells.length - 1].col + 1;

  const months: { label: string; col: number }[] = [];
  let lastMonth = -1;
  for (const c of cells) {
    const m = new Date(`${c.date}T00:00:00Z`).getUTCMonth();
    if (m !== lastMonth && c.row === 0) {
      if (!months.length || c.col - months[months.length - 1].col >= 3) {
        months.push({ label: monthFmt.format(new Date(`${c.date}T00:00:00Z`)), col: c.col });
      }
      lastMonth = m;
    }
  }

  const width = LEFT + weeks * STEP;
  const height = TOP + 7 * STEP;

  return (
    <div>
      <div dir="rtl" className="no-scrollbar overflow-x-auto">
        <div dir="ltr" className="min-w-[640px]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`Contribution calendar: ${days.reduce((n, d) => n + d.count, 0)} contributions from ${dayFmt.format(new Date(`${days[0].date}T00:00:00Z`))} to ${dayFmt.format(new Date(`${days[days.length - 1].date}T00:00:00Z`))}`}
          >
            {months.map((m) => (
              <text key={`${m.label}-${m.col}`} x={LEFT + m.col * STEP} y={10} className="fill-muted-foreground text-[9px]">
                {m.label}
              </text>
            ))}
            {[
              ["Mon", 1],
              ["Wed", 3],
              ["Fri", 5],
            ].map(([label, row]) => (
              <text key={label} x={0} y={TOP + (row as number) * STEP + CELL - 1} className="fill-muted-foreground text-[9px]">
                {label}
              </text>
            ))}
            {cells.map((c) => (
              <rect
                key={c.date}
                x={LEFT + c.col * STEP}
                y={TOP + c.row * STEP}
                width={CELL}
                height={CELL}
                rx={2.5}
                fill={FILL[c.level]}
              >
                <title>{`${c.count} contribution${c.count === 1 ? "" : "s"} on ${dayFmt.format(new Date(`${c.date}T00:00:00Z`))}`}</title>
              </rect>
            ))}
          </svg>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground" aria-hidden="true">
        <span>Less</span>
        {FILL.map((f) => (
          <span key={f} className="size-2.5 rounded-[2.5px]" style={{ background: f }} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}

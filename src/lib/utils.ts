/** Join class names, skipping falsy values. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** "2026-08-18" -> "Aug 2026" */
export function formatMonth(isoDate: string): string {
  return monthFmt.format(new Date(`${isoDate}T00:00:00Z`));
}

/** Span of PR merge dates, e.g. "Jun – Sep 2026". */
export function formatSpan(isoDates: string[]): string {
  const sorted = [...isoDates].sort();
  const first = formatMonth(sorted[0]);
  const last = formatMonth(sorted[sorted.length - 1]);
  if (first === last) return first;
  const [fm, fy] = first.split(" ");
  const [lm, ly] = last.split(" ");
  return fy === ly ? `${fm} – ${lm} ${ly}` : `${first} – ${last}`;
}

export function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

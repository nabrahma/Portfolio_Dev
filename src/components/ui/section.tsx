import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A home-page section: small title, then a two-tone lead line
 * ("first half in full colour, rest muted"), then the content.
 */
export function Section({
  id,
  title,
  lead,
  children,
  className,
}: {
  id?: string;
  title?: string;
  lead?: [ReactNode, ReactNode];
  children?: ReactNode;
  className?: string;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} data-label={title} aria-labelledby={title ? headingId : undefined} className={cn("scroll-mt-16", className)}>
      {title ? (
        <h2 id={headingId} className="text-base font-medium text-foreground">
          {title}
        </h2>
      ) : null}
      {lead ? <Lead className={title ? "mt-4" : undefined} parts={lead} /> : null}
      {children}
    </section>
  );
}

export function Lead({ parts, className }: { parts: [ReactNode, ReactNode]; className?: string }) {
  return (
    <p className={cn("type-lead", className)}>
      <span className="text-foreground">{parts[0]}</span>{" "}
      <span className="text-muted-foreground">{parts[1]}</span>
    </p>
  );
}

/** The small underlined "more" link under a section. */
export function MoreLink({ href, children, srLabel }: { href: string; children?: ReactNode; srLabel?: string }) {
  return (
    <Link
      href={href}
      className="ui-fast hit-area mt-6 inline-block text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
    >
      {children ?? "more"}
      {srLabel ? <span className="sr-only"> {srLabel}</span> : null}
    </Link>
  );
}

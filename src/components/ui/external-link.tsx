import type { AnchorHTMLAttributes, ReactNode } from "react";

/** A link that opens in a new tab and says so to screen readers. */
export function ExternalLink({
  href,
  children,
  srSuffix = "(opens in new tab)",
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode; srSuffix?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
      <span className="sr-only"> {srSuffix}</span>
    </a>
  );
}

import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";

/**
 * The single reading column every page sits in.
 */
export function PageShell({ children, footer = true }: { children: ReactNode; footer?: boolean }) {
  return (
    <div className="py-6 md:py-12">
      <div className="relative mx-auto w-full max-w-4xl px-(--pad-x)">
        <main id="main-content" className={footer ? "pt-6 md:pt-10" : "pt-6 pb-32 md:pt-10 md:pb-36"}>
          {children}
        </main>
        {footer ? <SiteFooter /> : null}
      </div>
    </div>
  );
}

/** Progressive blur pinned to the bottom of the viewport. */
export function BottomBlur() {
  return (
    <div aria-hidden="true" className="bottom-blur pointer-events-none fixed inset-x-0 bottom-0 z-[60] hidden h-20 sm:block">
      <div />
      <div />
    </div>
  );
}

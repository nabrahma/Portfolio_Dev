import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";

export default function NotFound() {
  return (
    <PageShell>
      <p className="font-pixel text-sm text-muted-foreground">exit status 404</p>
      <h1 className="type-display mt-4">
        <span className="text-foreground">Nothing here.</span>{" "}
        <span className="text-muted-foreground sm:block">The page moved, or never existed.</span>
      </h1>
      <Link
        href="/"
        className="ui-fast mt-8 inline-flex rounded-full border border-border bg-card px-4 py-1.5 text-sm hover:border-foreground/25"
      >
        Back home
      </Link>
    </PageShell>
  );
}

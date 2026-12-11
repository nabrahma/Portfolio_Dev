import type { Metadata } from "next";
import Link from "next/link";
import { LiveWord } from "@/components/home/live-words";
import { PageShell } from "@/components/layout/page-shell";
import { PlaygroundGrid } from "@/components/playground/playground-grid";
import { ArrowLeftIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Playground",
  description: "Four small islands rendered live as pixel art in your browser.",
  alternates: { canonical: "/playground" },
};

const wide = "[--row:min(88rem,calc(100vw-2rem))] lg:ml-[calc(50%-var(--row)/2)] lg:w-(--row)";

export default function PlaygroundPage() {
  return (
    <PageShell>
      {/* Everything lines up with the wide grid of islands, not the reading column. */}
      <div className={wide}>
        <Link href="/" className="ui-fast hit-area inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeftIcon size={14} />
          Home
        </Link>
      </div>
      <h1 className={`type-display mt-8 ${wide}`}>
        <LiveWord word="Playground" effect="visual" plain autoplay={700} />
      </h1>
      <PlaygroundGrid label="Islands" className={`mt-8 ${wide}`} />
    </PageShell>
  );
}

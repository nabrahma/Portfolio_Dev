import type { Metadata } from "next";
import Link from "next/link";
import { Gallery } from "@/components/art/gallery";
import { PageShell } from "@/components/layout/page-shell";
import { ExternalLink } from "@/components/ui/external-link";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { Lead } from "@/components/ui/section";
import { artstationUrl, renders } from "@/content/art";

export const metadata: Metadata = {
  title: "3D art",
  description: "Quiet, cinematic Blender renders: empty rooms, late kitchens, lonely streets.",
  alternates: { canonical: "/art" },
};

export default function ArtPage() {
  return (
    <PageShell>
      <Link href="/" className="ui-fast hit-area inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon size={14} />
        Home
      </Link>
      <h1 className="mt-8 text-xl font-medium tracking-[-0.015em]">3D art</h1>
      <Lead className="mt-4" parts={["Quiet rooms and lonely streets,", "lit and rendered in Blender."]} />
      <p className="mt-4 max-w-[44rem] text-base leading-relaxed text-muted-foreground">
        What I do when I am not writing code. {renders.length} renders, mostly made after midnight. More on{" "}
        <ExternalLink href={artstationUrl} className="link-underline text-foreground">
          ArtStation
        </ExternalLink>
        .
      </p>
      <Gallery renders={renders} />
    </PageShell>
  );
}

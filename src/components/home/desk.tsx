import { ClockTile, DotMarkTile, PolaroidTile } from "@/components/home/desk-widgets";
import { MusicCard } from "@/components/home/music-card";
import { ExternalLink } from "@/components/ui/external-link";
import { CommitIcon } from "@/components/ui/icons";
import { RelativeTime } from "@/components/ui/relative-time";
import { Lead } from "@/components/ui/section";
import { renders } from "@/content/art";
import { site } from "@/content/site";
import { getLatestCommit } from "@/lib/github";
import { getTrack } from "@/lib/music";

async function LatestCommitTile() {
  const commit = await getLatestCommit();
  const base =
    "group ui-fast relative flex h-full min-h-[148px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-4 hover:border-foreground/20 xl:aspect-square";

  if (!commit) {
    return (
      <ExternalLink href={site.github.url} className={base}>
        <p className="font-pixel text-[11px] text-muted-foreground">git log -1</p>
        <p className="text-base text-foreground">Commits live on GitHub.</p>
      </ExternalLink>
    );
  }

  return (
    <ExternalLink href={commit.url} className={base} srSuffix="on GitHub (opens in new tab)">
      <p className="flex items-center gap-2 font-pixel text-[11px] text-muted-foreground">
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent/60 motion-reduce:hidden" />
          <span className="relative size-2 rounded-full bg-accent" />
        </span>
        last push
      </p>
      <div className="min-w-0">
        <p className="line-clamp-3 text-[15px] leading-snug font-medium tracking-tight text-foreground">{commit.message}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
          <CommitIcon size={13} />
          <span className="font-pixel">{commit.sha}</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <RelativeTime iso={commit.date} />
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{commit.repo}</p>
      </div>
    </ExternalLink>
  );
}

async function Music() {
  const track = await getTrack();
  return <MusicCard track={track} />;
}

/**
 * The desk row. On wide screens it breaks out of the reading column,
 * like objects spread across a real desk.
 */
export function Desk() {
  const polaroids = [...renders.filter((r) => r.featured), ...renders.filter((r) => !r.featured)];
  return (
    <section aria-labelledby="desk-title" data-label="Desk" className="mt-20 md:mt-28">
      <h2 id="desk-title" className="sr-only">
        My desk
      </h2>
      <Lead parts={["My desk right now:", "what's playing, the time here, my last push, and a few things I made."]} />
      <div className="mt-6 grid grid-cols-2 items-stretch gap-4 [--row:min(88rem,calc(100vw-4rem))] sm:grid-cols-4 xl:ml-[calc(50%-var(--row)/2)] xl:w-(--row) xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
        <div className="col-span-2 xl:col-span-1">
          <Music />
        </div>
        <ClockTile timeZone={site.timeZone} label={site.timeZoneLabel} />
        <DotMarkTile />
        <div className="col-span-2 sm:col-span-3 xl:col-span-1">
          <LatestCommitTile />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <PolaroidTile renders={polaroids} />
        </div>
      </div>
    </section>
  );
}

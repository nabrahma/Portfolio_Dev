import Image from "next/image";
import { ProjectBlueprint } from "@/components/project/project-blueprint";
import type { Project } from "@/content/projects";
import { cn } from "@/lib/utils";

export type CoverData = Pick<Project, "slug" | "name" | "tagline" | "file" | "year" | "color" | "cover">;

/**
 * A project card face: the app peeking out of a tinted, dotted field, and a
 * label strip underneath. Sized with container units so it scales cleanly
 * from a 260px mobile card to a full-width hero.
 */
export function ProjectCover({
  project,
  sizes,
  eager = false,
  className,
}: {
  project: CoverData;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const { cover } = project;
  return (
    <div
      data-cover
      className={cn(
        "@container relative aspect-[8/5] overflow-hidden rounded-[14px] border border-border bg-card shadow-card",
        className,
      )}
    >
      {/* Art field */}
      <div
        className="absolute inset-x-0 top-0 bottom-[24%] overflow-hidden"
        style={{ background: `color-mix(in oklab, ${project.color} 13%, var(--card))` }}
      >
        <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-70" />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: `radial-gradient(90% 80% at 15% 0%, color-mix(in oklab, ${project.color} 22%, transparent), transparent 70%)` }}
        />
        {cover.layout === "window" ? (
          <div data-shot className="ui-fast absolute top-[11%] left-[7%] w-[104%] overflow-hidden rounded-tl-[1.6cqw] border border-border shadow-card duration-500 group-hover:-translate-y-[2%]">
            <Image
              src={cover.src}
              alt={cover.alt}
              width={cover.width}
              height={cover.height}
              sizes={sizes}
              loading={eager ? "eager" : "lazy"}
              className="block h-auto w-full"
            />
          </div>
        ) : (
          <div data-shot className="ui-fast absolute top-[9%] left-1/2 w-[30%] -translate-x-1/2 overflow-hidden rounded-[3.2cqw] border border-border shadow-card duration-500 group-hover:-translate-y-[3%]">
            <Image
              src={cover.src}
              alt={cover.alt}
              width={cover.width}
              height={cover.height}
              sizes={sizes}
              loading={eager ? "eager" : "lazy"}
              className="block h-auto w-full"
            />
          </div>
        )}
        {/* In # mode, a line drawing stands in for the screenshot. */}
        <ProjectBlueprint slug={project.slug} />
      </div>

      <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 z-[1] opacity-60 mix-blend-overlay" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] rounded-[14px] shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_0_rgb(0_0_0/0.06)]" />
      {/* Label strip */}
      <div className="absolute inset-x-0 bottom-0 z-[3] flex h-[24%] items-center justify-between gap-[3cqw] border-t border-border bg-card px-[5cqw]">
        <div className="min-w-0">
          <p className="truncate text-[max(14px,5.2cqw)] leading-none font-medium tracking-tight text-foreground">{project.name}</p>
          <p className="mt-[1.4cqw] truncate font-pixel text-[max(10px,2.7cqw)] leading-none text-muted-foreground">
            {project.tagline}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-[1.2cqw] rounded-full border border-border px-[2cqw] py-[0.9cqw] font-pixel text-[max(9px,2.3cqw)] leading-none text-muted-foreground">
          <span aria-hidden="true" className="size-[max(5px,1.4cqw)] rounded-full" style={{ background: project.color }} />
          {project.file}
        </span>
      </div>
    </div>
  );
}

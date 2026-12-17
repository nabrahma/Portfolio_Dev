import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { AttendanceDemo } from "@/components/project/attendance-demo";
import { ProjectCover } from "@/components/project/project-cover";
import { ExternalLink } from "@/components/ui/external-link";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "@/components/ui/icons";
import { getAdjacentProject, getProject, type ProjectImage, projects } from "@/content/projects";
import { cn } from "@/lib/utils";

/**
 * Every project page is prerendered, so letting the navigation wait for it
 * costs nothing, and the whole page commits at once, which is what lets the
 * card morph from the home page into the header.
 */
export const instant = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  const title = `${project.name}: ${project.tagline}`;
  return {
    title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: { title, description: project.summary },
  };
}

/** "https://github.com/nabrahma/Lathe" -> "github.com/nabrahma/Lathe" */
const pretty = (href: string) => href.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Split a paragraph after its first sentence, for the two-tone style. */
function twoTone(text: string): [string, string] {
  const m = text.match(/^(.+?[.!?])\s+([\s\S]*)$/);
  return m ? [m[1], m[2]] : [text, ""];
}

function Shot({ img, phone, color, wide }: { img: ProjectImage; phone: boolean; color: string; wide: boolean }) {
  return (
    <figure className={cn("flex min-w-0 flex-col", wide && "sm:col-span-2")}>
      <div
        data-sketch="screenshot"
        className={cn(
          "relative flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-border",
          phone ? "min-h-[30rem] px-6 py-10 lg:min-h-[38rem]" : "p-3 sm:p-6 lg:min-h-[30rem]",
        )}
        style={{ background: `color-mix(in oklab, ${color} 10%, var(--card))` }}
      >
        <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-60" />
        <Image
          src={img.src}
          alt={img.alt}
          width={img.width}
          height={img.height}
          sizes={phone ? "(min-width: 1024px) 300px, 60vw" : wide ? "(min-width: 1024px) 1400px, 100vw" : "(min-width: 1024px) 700px, 100vw"}
          className={cn("relative h-auto shadow-card", phone ? "w-[min(260px,70%)] rounded-[22px]" : "w-full rounded-lg border border-border")}
        />
      </div>
      <figcaption className="mt-2.5 text-sm text-muted-foreground">{img.label ?? img.alt}</figcaption>
    </figure>
  );
}

const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const next = getAdjacentProject(project.slug);
  const phone = project.cover.layout === "phone";
  const shots: ProjectImage[] = [project.cover, ...project.gallery];
  const problem = twoTone(project.problem);

  return (
    <PageShell footer={false}>
      <Link href="/projects" className="ui-fast hit-area inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon size={14} />
        Projects
      </Link>

      {/* Title on the left, the same card as on the home page on the right. */}
      <header data-label="Overview" className="mt-10 grid items-center gap-8 md:mt-14 md:grid-cols-[1fr_minmax(0,20rem)] md:gap-12">
        <ViewTransition name={`project-card-${project.slug}`}>
          <div className="md:order-last">
            <ProjectCover project={project} sizes="(min-width: 768px) 320px, 100vw" eager />
          </div>
        </ViewTransition>
        <div>
          <h1 className="rise-in type-display" style={stagger(0)}>
            <span className="text-foreground">{project.name}.</span>{" "}
            <span className="text-muted-foreground">{project.pitch.join(" ")}</span>
          </h1>
          <div className="rise-in mt-6 flex flex-wrap items-center gap-x-5 gap-y-1" style={stagger(1)}>
            {project.links.map((l) => (
              <ExternalLink
                key={l.href}
                href={l.href}
                className="group ui-fast hit-area flex items-center gap-1.5 text-base leading-relaxed text-muted-foreground hover:text-foreground"
              >
                {l.kind === "download" ? "Download" : pretty(l.href)}
                <ArrowUpRightIcon size={14} className="ui-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </ExternalLink>
            ))}
          </div>
        </div>
      </header>

      {/* Wide gallery that breaks out of the reading column. */}
      <div data-label="Screens" className="rise-in mt-16" style={stagger(2)}>
        <div className="grid gap-x-3 gap-y-8 sm:grid-cols-2 lg:ml-[calc(50%-var(--row)/2)] lg:w-(--row) lg:[--row:min(88rem,calc(100vw-4rem))]">
          {shots.map((img, i) => (
            <Shot
              key={img.src}
              img={img}
              phone={phone && img.src.endsWith(".png")}
              color={project.color}
              wide={!phone && shots.length % 2 === 1 && i === 0}
            />
          ))}
        </div>
      </div>

      {/* Prose: every paragraph leads with one sentence in full colour. */}
      <div data-label="Notes" className="mt-16 max-w-xl">
        <div className="space-y-6">
          <p className="text-lg leading-relaxed">
            <span className="text-foreground">{problem[0]}</span> <span className="text-muted-foreground">{problem[1]}</span>
          </p>
          {project.notes.map((n) => (
            <p key={n.title} className="text-lg leading-relaxed">
              <span className="text-foreground">{n.title}.</span> <span className="text-muted-foreground">{n.body}</span>
            </p>
          ))}
        </div>

        {project.stats ? (
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-border pt-6">
            {project.stats.map((s) => (
              <div key={s.label}>
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="mt-0.5 font-pixel text-xl text-foreground">{s.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {project.disclaimer ? <p className="mt-4 text-xs text-muted-foreground">{project.disclaimer}</p> : null}

        <p className="mt-8 text-sm text-muted-foreground">{project.stack.join(" · ")}</p>
      </div>

      {project.demo === "attendance" ? (
        <section data-label="Demo" className="mt-16" aria-labelledby="demo-title">
          <h2 id="demo-title" className="text-base font-medium">
            Try the maths
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">The same integer formulas the app runs, live.</p>
          <div className="mt-5">
            <AttendanceDemo />
          </div>
        </section>
      ) : null}

      <Link href={`/projects/${next.slug}`} className="group mt-16 flex items-center justify-between border-t border-border pt-6 text-sm">
        <span className="text-muted-foreground">Next</span>
        <span className="ui-fast inline-flex items-center gap-1.5 font-medium text-foreground">
          {next.name}
          <ArrowRightIcon size={14} className="ui-fast group-hover:translate-x-0.5" />
        </span>
      </Link>
    </PageShell>
  );
}

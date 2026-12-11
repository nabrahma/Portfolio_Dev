import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { ProjectCover } from "@/components/project/project-cover";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { Lead } from "@/components/ui/section";
import { projects } from "@/content/projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "Desktop tools, web apps and a trading engine, each with the engineering decisions behind it.",
  alternates: { canonical: "/projects" },
};

export default function ProjectsPage() {
  return (
    <PageShell>
      <Link href="/" className="ui-fast hit-area inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon size={14} />
        Home
      </Link>

      <h1 className="mt-8 text-xl font-medium tracking-[-0.015em]">Projects</h1>
      <Lead className="mt-4" parts={["Things I built because I needed them,", "and the decisions that made them hold up."]} />

      <ul data-label="Index" className="mt-10 grid list-none gap-x-6 gap-y-12 sm:grid-cols-2">
        {projects.map((p, i) => (
          <li key={p.slug}>
            <Link href={`/projects/${p.slug}`} className="group block rounded-[14px] outline-offset-4">
              <ViewTransition name={`project-card-${p.slug}`}>
                <div>
                  <ProjectCover project={p} sizes="(min-width: 640px) 420px, 92vw" eager={i < 2} className="ui-fast group-hover:-translate-y-1" />
                </div>
              </ViewTransition>
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <h2 className="text-base font-medium text-foreground">{p.name}</h2>
                <span className="font-pixel text-xs text-muted-foreground">{p.year}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.summary}</p>
              <p className="mt-2 font-pixel text-xs text-muted-foreground/80">
                {p.kind} · {p.stack.slice(0, 3).join(" · ")}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}

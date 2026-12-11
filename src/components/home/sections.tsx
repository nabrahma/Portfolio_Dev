import Image from "next/image";
import { ContributionGraph } from "@/components/home/contribution-graph";
import { Disclosure } from "@/components/ui/disclosure";
import { ExternalLink } from "@/components/ui/external-link";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { Section } from "@/components/ui/section";
import { education, roles } from "@/content/experience";
import { allMergedPrsUrl, contributions, mergedPrCount } from "@/content/open-source";
import { projects } from "@/content/projects";
import { otherPortfolios, site } from "@/content/site";
import { stack } from "@/content/stack";
import { brandIcons } from "@/lib/brand-icons";
import { getContributions } from "@/lib/github";
import { formatSpan } from "@/lib/utils";

const rowMeta = "mt-0.5 block text-sm text-muted-foreground";
const chip =
  "ui-fast inline-flex items-center gap-2 rounded-lg border border-border bg-card py-1 pr-2.5 pl-1 text-sm text-muted-foreground hover:border-foreground/20 hover:text-foreground";
const sep = <span aria-hidden="true" className="mx-1.5 opacity-40">|</span>;

/* ------------------------------------------------------------ open source */

export function OpenSourceSection() {
  return (
    <Section
      title="Open source"
      lead={[`${mergedPrCount} pull requests merged`, "into projects other people maintain."]}
    >
      <ul className="mt-6 flex list-none flex-col gap-6">
        {contributions.map((c) => (
          <li key={c.url}>
            <Disclosure
              summary={
                <>
                  <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="text-base text-foreground">
                      {c.org}/<span className="font-medium">{c.repo}</span>
                    </span>
                    <span className="text-sm text-muted-foreground">{c.language}</span>
                  </span>
                  <span className={rowMeta}>
                    {c.about}
                    {sep}
                    {c.prs.length} merged
                    {sep}
                    {formatSpan(c.prs.map((p) => p.merged))}
                  </span>
                </>
              }
            >
              <p className="text-sm leading-relaxed text-muted-foreground">{c.summary}</p>
              <ul className="mt-3 flex flex-col gap-1.5 border-l border-border pl-4">
                {c.prs.map((pr) => (
                  <li key={pr.url} className="text-sm">
                    <ExternalLink href={pr.url} className="ui-fast group/pr inline-flex items-baseline gap-2 text-foreground/85 hover:text-foreground">
                      <span className="font-pixel text-xs text-muted-foreground">#{pr.url.split("/").pop()}</span>
                      <span className="link-underline">{pr.title}</span>
                    </ExternalLink>
                  </li>
                ))}
              </ul>
            </Disclosure>
          </li>
        ))}
      </ul>
      <a
        href={allMergedPrsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="ui-fast hit-area mt-6 inline-block text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        all merged PRs<span className="sr-only"> on GitHub (opens in new tab)</span>
      </a>
    </Section>
  );
}

/* ------------------------------------------------------------- experience */

export function ExperienceSection() {
  return (
    <Section title="Experience" lead={["Shipping since 2020,", "first as a designer, now mostly as an engineer."]}>
      <ul className="mt-6 flex list-none flex-col gap-6">
        {roles.map((r) => (
          <li key={`${r.title}-${r.org}`}>
            <Disclosure
              summary={
                <>
                  <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="text-base text-foreground">
                      {r.title} <span className="text-muted-foreground">·</span> {r.org}
                    </span>
                    <span className="text-sm text-muted-foreground">{r.place}</span>
                  </span>
                  <span className={rowMeta}>
                    {r.type}
                    {sep}
                    {r.start} – {r.end}
                  </span>
                </>
              }
            >
              <p className="text-sm text-muted-foreground">{r.summary}</p>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed text-foreground/85 marker:text-muted-foreground/60">
                {r.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </Disclosure>
          </li>
        ))}
      </ul>

      <h3 className="mt-12 text-sm text-muted-foreground">Education</h3>
      <div className="mt-3">
        <p className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-base text-foreground">
            {education.degree} <span className="text-muted-foreground">·</span>{" "}
            <abbr title={education.schoolFull} className="no-underline">
              {education.school}
            </abbr>
          </span>
          <span className="text-sm text-muted-foreground">{education.place}</span>
        </p>
        <p className={rowMeta}>
          {education.note}
          {sep}
          {education.start} – {education.end}
        </p>
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------- activity */

export async function ActivitySection() {
  const calendar = await getContributions();
  const orgs = Array.from(new Set(contributions.map((c) => c.org)));

  return (
    <Section
      title="Activity"
      lead={
        calendar
          ? [`${calendar.total.toLocaleString("en-US")} contributions`, "in the last year."]
          : ["Most of it is on GitHub,", "in public."]
      }
    >
      <div className="mt-6 rounded-2xl border border-border bg-card p-4">
        {calendar ? (
          <ContributionGraph days={calendar.days} />
        ) : (
          <p className="text-sm text-muted-foreground">
            The contribution graph is taking a break.{" "}
            <ExternalLink href={site.github.url} className="link-underline text-foreground">
              See it on GitHub
            </ExternalLink>
            .
          </p>
        )}
      </div>

      <ul className="mt-4 flex list-none flex-wrap gap-2" aria-label="Repositories and organisations">
        {projects.map((p) => (
          <li key={p.slug} className="flex">
            <ExternalLink
              href={`https://github.com/${site.github.username}/${p.repo}`}
              srSuffix="on GitHub (opens in new tab)"
              className={chip}
            >
              <span aria-hidden="true" className="grid size-[22px] place-items-center rounded-md bg-muted">
                <span className="size-2 rounded-full" style={{ background: p.color }} />
              </span>
              {p.repo}
            </ExternalLink>
          </li>
        ))}
        {orgs.map((org) => (
          <li key={org} className="flex">
            <ExternalLink href={`https://github.com/${org}`} srSuffix="on GitHub (opens in new tab)" className={chip}>
              <Image src={`https://github.com/${org}.png?size=48`} alt="" width={22} height={22} className="size-[22px] rounded-md" unoptimized />
              @{org}
            </ExternalLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ------------------------------------------------------------------ stack */

export function StackSection() {
  return (
    <Section title="Tech stack" lead={["I pick the tool the problem asks for,", "then learn it properly."]}>
      <div className="mt-6 flex flex-col gap-5">
        {stack.map((g) => (
          <div key={g.group}>
            <h3 className="text-sm text-muted-foreground">{g.group}</h3>
            <ul className="mt-2 flex list-none flex-wrap items-center gap-2">
              {g.tools.map((tool) => {
                const icon = tool.icon ? brandIcons[tool.icon] : null;
                return (
                  <li key={tool.name} className="flex">
                    <ExternalLink
                      href={tool.href}
                      className="ui-fast group inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-sm text-foreground/85 hover:border-foreground/20 hover:text-foreground"
                    >
                      {icon ? (
                        <svg viewBox="0 0 24 24" className="size-3.5 fill-current text-muted-foreground transition-colors group-hover:text-(--brand)" style={{ "--brand": `#${icon.hex}` } as React.CSSProperties} aria-hidden="true">
                          <path d={icon.path} />
                        </svg>
                      ) : (
                        <span aria-hidden="true" className="grid size-3.5 place-items-center rounded-[3px] bg-muted font-pixel text-[8px] text-muted-foreground">
                          {tool.name.slice(0, 2)}
                        </span>
                      )}
                      {tool.name}
                    </ExternalLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------- elsewhere */

export function ElsewhereSection() {
  return (
    <Section title="Elsewhere" lead={["Same person,", "two other disciplines."]}>
      <ul className="mt-6 grid list-none gap-4 sm:grid-cols-2">
        {otherPortfolios.map((p) => (
          <li key={p.id} className="flex">
            <ExternalLink
              href={p.href}
              className="group ui-fast flex w-full flex-col rounded-2xl border border-border bg-card p-1 hover:border-foreground/20"
            >
              <span className="dot-grid relative grid aspect-[16/7] place-items-center overflow-hidden rounded-xl bg-muted/50">
                <span className="font-pixel text-2xl text-foreground/80 ui-fast group-hover:scale-105">
                  {p.id === "ux" ? "ux.fig" : "game.exe"}
                </span>
              </span>
              <span className="flex items-start justify-between gap-3 px-3 pt-3 pb-2.5">
                <span>
                  <span className="block text-base font-medium text-foreground">{p.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{p.blurb}</span>
                </span>
                <ArrowUpRightIcon size={16} className="ui-fast mt-1 shrink-0 text-muted-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
              </span>
            </ExternalLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}

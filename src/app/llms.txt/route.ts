import { education, roles } from "@/content/experience";
import { contributions, mergedPrCount } from "@/content/open-source";
import { projects } from "@/content/projects";
import { otherPortfolios, site, socials } from "@/content/site";

/**
 * A plain-text summary for language models and anyone who prefers text.
 * Generated from the same content as the pages, so it never drifts.
 */
export function GET() {
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.role}. ${site.description}`,
    "",
    `Location: ${site.location}. ${site.availability.lead} ${site.availability.rest}`,
    `Email: ${site.email}`,
    ...socials.filter((s) => s.href.startsWith("http")).map((s) => `${s.label}: ${s.href}`),
    "",
    "## Projects",
    "",
    ...projects.flatMap((p) => [
      `### ${p.name} (${p.year}): ${p.tagline}`,
      `${site.url}/projects/${p.slug}`,
      p.summary,
      `Stack: ${p.stack.join(", ")}`,
      ...p.links.map((l) => `${l.label}: ${l.href}`),
      "",
    ]),
    `## Open source (${mergedPrCount} merged pull requests)`,
    "",
    ...contributions.map((c) => `- ${c.org}/${c.repo} (${c.language}, ${c.prs.length} merged): ${c.summary}`),
    "",
    "## Experience",
    "",
    ...roles.map((r) => `- ${r.title}, ${r.org} (${r.start} – ${r.end}): ${r.summary}`),
    "",
    "## Education",
    "",
    `- ${education.degree}, ${education.schoolFull} (${education.start} – ${education.end})`,
    "",
    "## Also here",
    "",
    `- Playground (four pixel-art islands rendered live with three.js): ${site.url}/playground`,
    `- 3D art (Blender renders): ${site.url}/art`,
    "",
    "## Other portfolios",
    "",
    ...otherPortfolios.map((p) => `- ${p.title}: ${p.href}`),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

import type { CommandItem } from "@/components/command-menu";
import { projects } from "@/content/projects";
import { otherPortfolios, site, socials } from "@/content/site";

/** Built on the server and handed to the client menu as plain data. */
export function buildCommands(): CommandItem[] {
  return [
    { id: "home", label: "Home", group: "Pages", action: { type: "link", href: "/" } },
    { id: "projects", label: "All projects", group: "Pages", action: { type: "link", href: "/projects" } },
    { id: "playground", label: "Playground", group: "Pages", hint: "pixel islands", keywords: "three.js pixel art isometric 3d islands", action: { type: "link", href: "/playground" } },
    { id: "art", label: "3D art", group: "Pages", hint: "Blender renders", keywords: "blender renders gallery", action: { type: "link", href: "/art" } },
    ...projects.map<CommandItem>((p) => ({
      id: `project-${p.slug}`,
      label: p.name,
      group: "Projects",
      hint: p.tagline,
      keywords: `${p.kind} ${p.stack.join(" ")}`,
      action: { type: "link", href: `/projects/${p.slug}` },
    })),
    { id: "copy-email", label: "Copy email address", group: "Actions", hint: site.email, keywords: "contact mail", action: { type: "copy", value: site.email } },
    { id: "theme", label: "Toggle light / dark", group: "Actions", keywords: "theme dark light mode", action: { type: "theme" } },
    ...(site.resume
      ? [{ id: "resume", label: "Open résumé", group: "Actions", keywords: "cv resume pdf", action: { type: "link", href: site.resume, external: true } } satisfies CommandItem]
      : []),
    ...socials
      .filter((s) => s.href.startsWith("http"))
      .map<CommandItem>((s) => ({
        id: `social-${s.icon}`,
        label: s.label,
        group: "Elsewhere",
        hint: s.handle,
        action: { type: "link", href: s.href, external: true },
      })),
    ...otherPortfolios.map<CommandItem>((p) => ({
      id: `portfolio-${p.id}`,
      label: p.title,
      group: "Elsewhere",
      hint: p.host,
      keywords: p.id === "ux" ? "design figma" : "games unity blender",
      action: { type: "link", href: p.href, external: true },
    })),
  ];
}

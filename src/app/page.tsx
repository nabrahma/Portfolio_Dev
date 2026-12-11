import { ArtSection } from "@/components/home/art-section";
import { Desk } from "@/components/home/desk";
import { PlaygroundSection } from "@/components/home/playground-section";
import { Intro } from "@/components/home/intro";
import { ProjectDeck } from "@/components/home/project-deck";
import {
  ActivitySection,
  ElsewhereSection,
  ExperienceSection,
  OpenSourceSection,
  StackSection,
} from "@/components/home/sections";
import { TabbedSections } from "@/components/home/tabbed-sections";
import { PageShell } from "@/components/layout/page-shell";
import { MoreLink, Section } from "@/components/ui/section";
import { featuredProjects } from "@/content/projects";

export default function HomePage() {
  const deck = featuredProjects.map(({ slug, name, tagline, file, year, color, cover }) => ({
    slug,
    name,
    tagline,
    file,
    year,
    color,
    cover,
  }));

  return (
    <PageShell>
      <Intro />

      <Section id="projects" title="Projects" className="mt-16 md:mt-24">
        <ProjectDeck projects={deck} />
        <MoreLink href="/projects" srLabel="projects" />
      </Section>

      <div data-label="Work" className="mt-16 md:mt-24">
        <TabbedSections
          tabs={[
            { id: "open-source", label: "Open source", content: <OpenSourceSection /> },
            { id: "experience", label: "Experience", content: <ExperienceSection /> },
            { id: "playground", label: "Playground", content: <PlaygroundSection /> },
            { id: "activity", label: "Activity", content: <ActivitySection /> },
            { id: "stack", label: "Stack", content: <StackSection /> },
            { id: "elsewhere", label: "Elsewhere", content: <ElsewhereSection /> },
          ]}
        />
      </div>

      <ArtSection />

      <Desk />
    </PageShell>
  );
}

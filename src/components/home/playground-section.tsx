import { PlaygroundGrid } from "@/components/playground/playground-grid";
import { MoreLink, Section } from "@/components/ui/section";

export function PlaygroundSection() {
  return (
    <Section title="Playground" lead={["Things I make for fun,", "to learn how they work."]}>
      <PlaygroundGrid className="mt-6" />
      <MoreLink href="/playground" srLabel="the playground" />
    </Section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { MoreLink, Section } from "@/components/ui/section";
import { featuredRenders, renders } from "@/content/art";

/** Three renders, greyscale until you point at them. */
export function ArtSection() {
  return (
    <Section id="art" title="3D art" className="mt-20 md:mt-28" lead={["And some 3D renders,", "made in Blender, mostly at night."]}>
      <ul className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
        {featuredRenders.map((r, i) => (
          <li key={r.slug} className="min-w-0">
            <Link href={`/art#${r.slug}`} className="group block rounded-2xl border border-border bg-card p-1 outline-offset-4 transition-colors hover:border-foreground/20">
              <span data-sketch="render" className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-neutral-900">
                <Image
                  src={r.src}
                  alt={r.title}
                  fill
                  sizes="(min-width: 896px) 270px, 31vw"
                  placeholder="blur"
                  blurDataURL={r.blur}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="object-cover grayscale transition-[filter,scale] duration-700 ease-(--ease-out-soft) group-hover:scale-[1.04] group-hover:grayscale-0"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <MoreLink href="/art" srLabel={`all ${renders.length} renders`}>
        all {renders.length} renders
      </MoreLink>
    </Section>
  );
}

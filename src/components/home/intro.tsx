import Image from "next/image";
import Link from "next/link";
import { LiveWord } from "@/components/home/live-words";
import { CopyEmail } from "@/components/ui/copy-email";
import { ExternalLink } from "@/components/ui/external-link";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import { Monogram } from "@/components/ui/monogram";
import { site, socials } from "@/content/site";

const linkCls = "ui-fast text-foreground link-underline";
const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function Intro() {
  const github = socials.find((s) => s.icon === "github")!;
  const linkedin = socials.find((s) => s.icon === "linkedin")!;

  return (
    <div data-label="Intro">
      <div className="rise-in flex items-center gap-3.5" style={stagger(0)}>
        <Monogram className="h-8 shrink-0" />
        <div>
          <h1 className="text-xl font-medium tracking-[-0.015em] text-foreground">{site.name}</h1>
          <p className="mt-0.5 text-base text-muted-foreground">{site.role}</p>
        </div>
      </div>

      <p className="type-display rise-in mt-12" style={stagger(1)}>
        <span className="text-foreground">I build the tools I wish existed:</span>{" "}
        <span className="text-muted-foreground sm:block">
          full <LiveWord word="stack" effect="stack" />, <LiveWord word="visual" effect="visual" /> first, and{" "}
          <LiveWord word="open" effect="open" /> by default.
        </span>
      </p>

      <p className="rise-in mt-6 max-w-[44rem] text-base leading-relaxed text-pretty text-muted-foreground" style={stagger(2)}>
        Right now I&apos;m turning{" "}
        <Link href="/projects/shortcircuit" className={linkCls}>
          ShortCircuit
        </Link>{" "}
        into a sharper, harder-to-fool trading engine.{" "}
        <span className="sm:block">
          I build open-source tools that run on your own machine, like{" "}
          <Link href="/projects/lathe" className={linkCls}>
            <Image src="/projects/lathe/logo.svg" alt="" width={16} height={16} className="mr-1 inline-block size-[1em] rounded-[3px] align-[-0.15em]" />
            Lathe
          </Link>{" "}
          and{" "}
          <Link href="/projects/burrow" className={linkCls}>
            Burrow
          </Link>
          .
        </span>{" "}
        <span className="sm:block">
          I care how things look as much as how they work, and after dark I&apos;m a{" "}
          <Link href="/art" className={linkCls}>
            3D artist
          </Link>{" "}
          :)
        </span>
      </p>

      <div className="rise-in mt-6 flex flex-wrap items-center gap-x-5 gap-y-1" style={stagger(3)}>
        <CopyEmail email={site.email} />
        <ExternalLink
          href={github.href}
          className="ui-fast hit-area flex items-center gap-1.5 text-base leading-relaxed text-muted-foreground hover:text-foreground"
          srSuffix="on GitHub (opens in new tab)"
        >
          <GitHubIcon size={15} />
          {github.handle}
        </ExternalLink>
        <ExternalLink
          href={linkedin.href}
          className="ui-fast hit-area flex items-center gap-1.5 text-base leading-relaxed text-muted-foreground hover:text-foreground"
          srSuffix="on LinkedIn (opens in new tab)"
        >
          <LinkedInIcon size={14} />
          {linkedin.handle}
        </ExternalLink>
      </div>
    </div>
  );
}

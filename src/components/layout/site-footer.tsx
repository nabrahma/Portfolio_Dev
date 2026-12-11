import Link from "next/link";
import { FooterMark } from "@/components/layout/footer-mark";
import { ExternalLink } from "@/components/ui/external-link";
import { FileIcon, MailIcon, socialIcons } from "@/components/ui/icons";
import { Lead } from "@/components/ui/section";
import { otherPortfolios, site, socials } from "@/content/site";

/** Monogram, closing call to action, social icons, machine-readable links. */
export function SiteFooter() {
  return (
    <footer className="mt-24 md:mt-32">
      <FooterMark />

      <div className="mt-10 text-center">
        <Lead parts={[site.availability.lead, site.availability.rest]} />
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <a
            href={`mailto:${site.email}`}
            className="ui-fast hit-area flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground sm:text-base"
          >
            <MailIcon size={16} />
            {site.email}
          </a>
          {site.resume ? (
            <a href={site.resume} className="ui-fast hit-area flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground sm:text-base">
              <FileIcon size={16} />
              Résumé
            </a>
          ) : null}
        </div>
      </div>

      <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-7 gap-y-3" aria-label="Elsewhere">
        {socials.map((s) => {
          const Icon = socialIcons[s.icon];
          const cls = "ui-fast hit-area flex items-center text-muted-foreground hover:-translate-y-0.5 hover:text-foreground";
          return (
            <li key={s.label} className="flex">
              {s.href.startsWith("http") ? (
                <ExternalLink href={s.href} className={cls} srSuffix={`${s.label} (opens in new tab)`}>
                  <Icon size={20} />
                </ExternalLink>
              ) : (
                <a href={s.href} className={cls} aria-label={s.label}>
                  <Icon size={20} />
                </a>
              )}
            </li>
          );
        })}
      </ul>

      <div className="type-kicker mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pb-28 text-[0.65rem] text-muted-foreground/70">
        {otherPortfolios.map((p) => (
          <ExternalLink key={p.id} href={p.href} className="ui-fast hover:text-foreground">
            {p.id === "ux" ? "UX portfolio" : "Game portfolio"}
          </ExternalLink>
        ))}
        <span aria-hidden="true">·</span>
        <Link href="/llms.txt" prefetch={false} className="ui-fast hover:text-foreground">llms.txt</Link>
        <Link href="/sitemap.xml" prefetch={false} className="ui-fast hover:text-foreground">sitemap</Link>
      </div>
    </footer>
  );
}

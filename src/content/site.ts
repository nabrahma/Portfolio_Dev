/**
 * Everything personal lives here. Change a fact once and every page,
 * the metadata, sitemap, llms.txt and the command menu pick it up.
 */
export const site = {
  name: "Nabaskar Brahma",
  shortName: "nabaskar",
  role: "Creative Developer, Designer & 3D Artist",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://nabaskarbrahma-portfolio-sde.vercel.app").replace(/\/$/, ""),
  description:
    "Nabaskar Brahma, creative developer, designer and 3D artist. Offline-first desktop tools, full-stack web apps, a live trading engine, and Go contributions to CNCF's kthena.",
  location: "India",
  timeZone: "Asia/Kolkata",
  timeZoneLabel: "IST",
  email: "nabaskarbrahma1624@gmail.com",
  /** Drop a PDF at public/resume.pdf and set this to "/resume.pdf" to show the résumé link. */
  resume: null as string | null,
  availability: {
    lead: "Open to work,",
    rest: "Summer 2027 internships and 2028 roles.",
  },
  github: {
    username: "nabrahma",
    url: "https://github.com/nabrahma",
  },
  revision: "Dec 2026",
  /**
   * The desk's music card. Artwork comes from Apple's public lookup
   * (appleTrackId: the number at the end of a music.apple.com song link).
   * Sound comes from the song's official YouTube upload, which plays the
   * full track for everyone, from `startAt` seconds, with a fade-in.
   */
  music: {
    title: "Fake Plastic Trees",
    artist: "Radiohead",
    appleTrackId: 1097862845,
    youtubeId: "n5h0qHwNrHk",
    startAt: 158, // 2:38
  },
} as const;

export type SocialLink = {
  label: string;
  href: string;
  handle: string;
  icon: "github" | "linkedin" | "artstation" | "itch" | "mail";
};

export const socials: SocialLink[] = [
  { label: "GitHub", href: "https://github.com/nabrahma", handle: "@nabrahma", icon: "github" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/nabaskar/", handle: "in/nabaskar", icon: "linkedin" },
  { label: "ArtStation", href: "https://www.artstation.com/nabaskar", handle: "nabaskar", icon: "artstation" },
  { label: "itch.io", href: "https://nabaskarbrahma.itch.io/", handle: "nabaskarbrahma", icon: "itch" },
  { label: "Email", href: `mailto:${site.email}`, handle: site.email, icon: "mail" },
];

/** The two sibling portfolios. */
export const otherPortfolios = [
  {
    id: "ux",
    title: "UX & product design",
    blurb: "Research-led case studies: interviews, review mining, prototypes and accessibility audits.",
    href: "https://nabaskarbrahma-portfolio-ux.vercel.app/",
    host: "portfolio-ux",
  },
  {
    id: "games",
    title: "Games & tech art",
    blurb: "Small, strange horror games, Blender tools, shaders, and the QA that keeps them shipping.",
    href: "https://nabaskarbrahma-portfolio-game.vercel.app/",
    host: "portfolio-game",
  },
] as const;

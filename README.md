# Portfolio — Nabaskar Brahma

My software-engineering portfolio: projects, open source, a playground of pixel-art islands, 3D renders, and a desk of small live widgets. Press **#** in the dock to jump into a pixel-blueprint world on a curved screen.

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4, Motion, Lenis, three.js.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run lint
```

Node 20.9 or newer.

## Deploy on Vercel

1. Import this repository in Vercel. It detects Next.js; the defaults (root directory `./`, `npm run build`) are right.
2. Optional environment variables (see `.env.example`):
   - `NEXT_PUBLIC_SITE_URL`: the final domain, used for canonical URLs, the sitemap and social cards. Without it the site assumes `https://nabaskarbrahma-portfolio-sde.vercel.app`.
   - `GITHUB_TOKEN`: a fine-grained token with no extra permissions. Uses GitHub's own API for the contribution graph instead of a public mirror, and raises rate limits.

The home page is static and refreshes its GitHub data at most once an hour.

## Where things live

```text
src/
  content/             edit these; everything else reads from them
    site.ts            name, role, email, socials, résumé, availability, the song on the desk
    projects.ts        projects: order, copy, stats, screenshots
    open-source.ts     merged upstream pull requests
    experience.ts      roles and education
    stack.ts           tech stack chips
    art.ts             3D renders (files in public/art/)
  app/                 routes: /, /projects, /projects/[slug], /art, /playground, sitemap, robots, llms.txt, OG image
  components/
    home/              intro, project deck, tabs, desk widgets, music card
    project/           project cover card and its # mode line drawings
    playground/        pixel islands (three.js + pixelfx effects, loaded on demand)
      world/           engine, pixel pipeline, island parts, the four worlds
    art/               gallery and lightbox
    layout/            page shell, dock, footer, # world mode (stars worker, blueprint overlay)
    ui/                small reusable pieces (icons, theme, mark…)
  lib/                 GitHub and iTunes fetching (cached), helpers
public/projects/<slug>/   screenshots for each project
public/art/               renders
```

### Add a project

1. Put screenshots in `public/projects/<slug>/`.
2. Add an entry to `src/content/projects.ts`. The home deck, `/projects`, its detail page, the sitemap, `llms.txt` and the command menu update themselves.
3. Optional: add a line drawing for # mode in `src/components/project/project-blueprint.tsx`.

### Change the song on the desk

Set `music` in `src/content/site.ts`: title, artist, `appleTrackId` (for the album art), `youtubeId` and `startAt` (seconds).

### Add a render

Export a WebP (about 2000px on the long side) to `public/art/` and add it to `src/content/art.ts`. Renders marked `featured` and listed in `FEATURED_ORDER` show on the home page.

### Add your résumé

Put the PDF at `public/resume.pdf` and set `resume: "/resume.pdf"` in `src/content/site.ts`.

## Credits

- The playground's pixel effects (fire, sparks, smoke, splashes, glints, glows) are drawn with the core of
  [pixelfx](https://github.com/patch-gg/pixelfx) by Patch, which adapts Hugo Duprez's
  [Sprite Fusion pixel art VFX](https://www.spritefusion.com/pixel-art-vfx). MIT; the licence is in
  `src/components/playground/world/pixelfx/LICENSE`.
- The islands' outline pass follows three.js's `RenderPixelatedPass` (MIT), after t3ssel8r's pixel-art renders.

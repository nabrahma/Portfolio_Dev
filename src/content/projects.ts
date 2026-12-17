/**
 * Projects. To add one:
 *   1. Put its screenshots in public/projects/<slug>/
 *   2. Add an entry below (order here = order on the site)
 * The home deck, /projects, /projects/<slug>, the sitemap, llms.txt and
 * the command menu are all generated from this list.
 */

export type ProjectImage = {
  src: string;
  alt: string;
  /** Short caption under the image on the project page. */
  label?: string;
  width: number;
  height: number;
};

export type ProjectLink = {
  label: string;
  href: string;
  kind: "source" | "live" | "download";
};

export type Project = {
  slug: string;
  name: string;
  /** Short line shown on the card, in mono. */
  tagline: string;
  /** File-name style label on the card tab, e.g. lathe.go */
  file: string;
  kind: string;
  year: number;
  status: string;
  role: string;
  /** Two-part statement: the first half reads in full colour, the rest muted. */
  pitch: [string, string];
  summary: string;
  problem: string;
  built: string[];
  notes: { title: string; body: string }[];
  stats?: { value: string; label: string }[];
  disclaimer?: string;
  stack: string[];
  links: ProjectLink[];
  repo: string;
  /** Brand colour, used as a quiet tint on the cover. */
  color: string;
  cover: ProjectImage & { layout: "window" | "phone" };
  gallery: ProjectImage[];
  /** Shown in the fanned deck on the home page (up to five). */
  featured?: boolean;
  /** A live, interactive demo rendered on the project page. */
  demo?: "attendance";
};

const gh = (repo: string) => `https://github.com/nabrahma/${repo}`;

export const projects: Project[] = [
  {
    slug: "shortcircuit",
    featured: true,
    name: "ShortCircuit",
    tagline: "Intraday execution engine",
    file: "shortcircuit.py",
    kind: "Trading system",
    year: 2026,
    status: "Live, personal · v2.1",
    role: "Solo: architecture, engineering, operations",
    pitch: ["If it can't prove the fill,", "it doesn't trade."],
    summary:
      "A plug-and-play intraday execution engine for the Fyers broker on NSE. Write a strategy; the engine handles market data, risk gates, orders, stop-losses, exits and broker reconciliation, with every API call rate-metered.",
    problem:
      "Most retail trading bots are a signal script with a broker call bolted on. They trust a stale quote, assume an order filled, and lose money days later in a way that looks like bad luck rather than a bug.",
    built: [
      "A strategy SDK: a plug-in looks at one candidate and answers one question. Universe, data, gates, orders, stops, exits and reconciliation belong to the engine.",
      "WebSocket-first market data with an explicit freshness state machine: uninitialised, priming, ready, degraded, recovering.",
      "An execution pipeline: trigger break, capital-slot check, entry, fill confirmation, broker-side stop, active monitor.",
      "Reconciliation against the broker every 6 seconds during market hours, with seven divergence categories, each tested.",
      "Telegram command and control, a PostgreSQL audit trail, and Parquet logs for an ML feedback loop.",
    ],
    notes: [
      {
        title: "Brain and muscle, enforced",
        body: "The strategy layer imports nothing from the runtime: no brokers, sockets or Telegram. A test parses the imports and fails the build if that boundary is crossed.",
      },
      {
        title: "Known is not fresh",
        body: "A cached quote is not live data. The engine treats that distinction as a safety property, after a reconnect once looked healthy while no tick had arrived.",
      },
      {
        title: "Tests cannot reach a broker",
        body: "A fixture blocks every outbound socket, so a test that reaches for a live broker fails instead of placing an order. Property-based tests check invariants such as VWAP staying inside the traded range.",
      },
      {
        title: "Success that did nothing",
        body: "Six of the eight real bugs found in operation had the same shape: something reported success while doing nothing. All were found by reading logs against the code and asking whether the numbers agreed.",
      },
      {
        title: "Honest coverage",
        body: "Coverage is concentrated where an error is hardest to notice. Modules below their floor are listed in KNOWN_GAPS.md instead of hidden behind a global average.",
      },
    ],
    stats: [
      { value: "~2,400", label: "symbols scanned" },
      { value: "9 ms", label: "p50 scan latency" },
      { value: "496", label: "tests in ~30 s" },
      { value: "6 s", label: "reconciliation cadence" },
    ],
    disclaimer: "Engineering metrics only. Not investment advice, and no performance claims.",
    stack: ["Python", "asyncio", "Fyers API", "WebSocket", "PostgreSQL", "Docker", "pytest", "Telegram", "Parquet", "GitHub Actions"],
    links: [{ label: "Source", href: gh("ShortCircuit"), kind: "source" }],
    repo: "ShortCircuit",
    color: "#22c55e",
    cover: { src: "/projects/shortcircuit/cover.svg", label: "A session, annotated", alt: "An intraday price chart stretching above VWAP, rejecting, and breaking its trigger level", width: 1600, height: 1000, layout: "window" },
    gallery: [
      { src: "/projects/shortcircuit/pipeline.svg", label: "The execution plane", alt: "ShortCircuit's execution pipeline, from signal to active monitor", width: 1600, height: 900 },
    ],
  },
  {
    slug: "focus-forest",
    featured: true,
    name: "Focus Forest",
    tagline: "Focus timer, pixel forest",
    file: "focus-forest.ts",
    kind: "Full-stack web app",
    year: 2026,
    status: "Live",
    role: "Solo: product, engineering, pixel art",
    pitch: ["Every focused minute grows a tree.", "Every day you show up plants one on your island."],
    summary:
      "A focus timer that grows a pixel-art forest on a floating island, one tree for every day you show up. Spend the leaves you earn building on your island, visit friends' islands, race weekly leagues and follow Mio's story across a year. Everything, from the art to the lofi radio, is generated by code.",
    problem:
      "Students fight three problems at once: distraction, no accountability when studying alone, and no visible record of long-term effort. Timers and to-do apps each handle one of them in isolation.",
    built: [
      "Sessions from 15 to 90 minutes grow today's tree through five stages, and every day you focus plants a new one.",
      "Build mode: spend leaves on paths, ponds, lanterns and benches, drag anything anywhere, and buy land in up to 16 rings.",
      "Mio's story in three books, unlocked by focusing rather than bingeing; each chapter wakes one of the dead islands around yours.",
      "Weekly leagues of 25 at your level, squads of up to five, friends' islands to visit and shareable tree cards.",
      "Guest mode with no account, offline sessions, Web Push, data export and account deletion.",
    ],
    notes: [
      {
        title: "Drawn in code",
        body: "The island, trees, Mio, clouds, icons and logo are all drawn on a palette-indexed pixel buffer by an isometric renderer. Tests walk Mio across islands of 1, 12, 143 and 365 days and check she never walks through water, buildings, fences or trees.",
      },
      {
        title: "Honest, not anxious",
        body: "A session you give up does not count, and growth you already have is never taken away. League points cap at four a day, so nobody can grind past you.",
      },
      {
        title: "The server keeps score",
        body: "Clients send minutes and task status; growth is computed by the score engine on the server, so a tree cannot be grown from the browser console.",
      },
      {
        title: "Midnight is local",
        body: "A job finalises each player's day at their own local midnight, in their own time zone, instead of one UTC cutoff for everyone.",
      },
      {
        title: "A radio with no files",
        body: "Amagi FM synthesises chords, drums and vinyl crackle live with Web Audio. The wall clock decides what plays, so everyone hears the same broadcast.",
      },
      {
        title: "No auth vendor",
        body: "Sign-in runs inside the API with Better Auth: scrypt-hashed passwords and sessions kept in Postgres behind an httpOnly cookie, so logging out ends a session at once.",
      },
    ],
    stack: ["TypeScript", "React", "Vite", "Tailwind CSS", "TanStack Query", "Zustand", "Canvas", "Web Audio", "Express", "Zod", "Prisma", "PostgreSQL", "Better Auth", "Redis", "BullMQ", "Render", "Vercel"],
    links: [
      { label: "Live", href: "https://focus-forest-omega.vercel.app", kind: "live" },
      { label: "Source", href: gh("Focus-Forest"), kind: "source" },
    ],
    repo: "Focus-Forest",
    color: "#2244f2",
    cover: { src: "/projects/focus-forest/focus.png", label: "Focus", alt: "Focus Forest's Focus page: a floating pixel-art island of trees, Mio, and the timer set to 25 minutes", width: 1600, height: 900, layout: "window" },
    gallery: [
      { src: "/projects/focus-forest/forest.png", label: "My forest, after 143 days", alt: "The island after 143 days, with its score, leaves and stats", width: 1600, height: 900 },
      { src: "/projects/focus-forest/build.png", label: "Build mode", alt: "Build mode: the shop beside a close-up of the island", width: 1600, height: 900 },
      { src: "/projects/focus-forest/story.png", label: "Mio's story", alt: "Mio introducing herself at the start of the story", width: 1600, height: 900 },
      { src: "/projects/focus-forest/session.png", label: "Focusing", alt: "A focus session: today's sapling on its own small island", width: 1600, height: 900 },
    ],
  },
  {
    slug: "presently",
    featured: true,
    demo: "attendance",
    name: "Presently",
    tagline: "Know what you can miss",
    file: "presently.tsx",
    kind: "Progressive web app",
    year: 2026,
    status: "Live",
    role: "Solo: design, engineering",
    pitch: ["Can I skip today?", "Answered the moment you open it."],
    summary:
      "An installable, offline-first attendance tracker that answers “can I skip today?” before anything else. Every subject is judged on its own and drawn as a line on a transit map, from the first class of the semester to the last. Built for my own college, ABV-IIITM Gwalior, whose academic calendars are built in.",
    problem:
      "A percentage tells you where you have been, not what to do next. Students do the arithmetic in their heads, subject by subject, and get it wrong in exactly the case that matters: one class from the line.",
    built: [
      "“Can I skip today?” lit on a dot-matrix panel, with what skipping each class would cost beside it.",
      "Three numbers per subject: where you stand, the classes left this semester, and how many of those you can miss.",
      "Every subject as a transit-map route: missed classes as coral stops, today as a white station, skippable classes dashed in lime.",
      "A what-if planner: drag to the skips you have in mind and see where the semester lands.",
      "A calendar that grows a pixel flower for every kept day, and CSV export of everything.",
    ],
    notes: [
      {
        title: "Integer maths, on purpose",
        body: "In floating point, 0.75 × 20 is 14.999999999999998, which turns an exactly-on-target record into an off-by-one. Every formula runs in integer space, so 74.96% counts as below 75% even though it displays as 75.0.",
      },
      {
        title: "Forecast to the end of term",
        body: "With the semester's dates and timetable, it counts every class still to come, breaks taken out, and solves for how many can be missed while still finishing on target. If the target is out of reach, it says so.",
      },
      {
        title: "Every subject stands alone",
        body: "Colleges judge each subject on its own, so Presently never shows an average that hides a subject falling behind, and skips never add up across subjects.",
      },
      {
        title: "An offline outbox",
        body: "A change is queued before its request leaves and cleared only when the server confirms, so closing the app mid-request loses nothing. Ten quick edits collapse into one request.",
      },
      {
        title: "Locked in the database",
        body: "Every row is scoped to its owner with Postgres row-level security, and a trigger rejects attendance filed against a subject you do not own.",
      },
    ],
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Motion", "Supabase", "PostgreSQL", "Workbox", "Vercel"],
    links: [
      { label: "Live", href: "https://presently-beta.vercel.app", kind: "live" },
      { label: "Source", href: gh("Presently"), kind: "source" },
    ],
    repo: "Presently",
    color: "#c6f135",
    cover: { src: "/projects/presently/desktop.png", label: "Today", alt: "Presently on a desktop: 'Can I skip today?' answered on an LED panel, today's check-in, and every subject as a route to the end of the semester", width: 1440, height: 900, layout: "window" },
    gallery: [
      { src: "/projects/presently/desktop-subjects.png", label: "Subjects", alt: "Subjects as folders in pink, blue and green, each with its verdict, attendance and route", width: 1440, height: 900 },
      { src: "/projects/presently/desktop-subject.png", label: "Plan your skips", alt: "One subject with its route, the what-if planner and its full history", width: 1440, height: 900 },
      { src: "/projects/presently/desktop-calendar.png", label: "The calendar grows a garden", alt: "The calendar: a pixel flower on every day attended and a coral cross where a class was missed", width: 1440, height: 900 },
    ],
  },
  {
    slug: "burrow",
    featured: true,
    name: "Burrow",
    tagline: "Careful Windows disk cleaner",
    file: "burrow.ps1",
    kind: "Windows app",
    year: 2026,
    status: "Released · v1.1",
    role: "Solo: design, engineering",
    pitch: ["A disk cleaner that never makes you guess.", "Every row explains itself, every run can be undone."],
    summary:
      "A Windows disk cleaner that explains every item it finds, refuses to touch what you cannot get back, and can undo a whole run. One folder, nothing to install, runs on the PowerShell built into Windows 10 and 11.",
    problem:
      "Windows fills up quietly with package caches, editor leftovers, superseded drivers and virtual disks that only grow. Most cleaners show you a number and a big button, or a list of paths you have to research yourself.",
    built: [
      "Seven tabs: Clean, Explore, Purge, Big files, Apps, Health and History.",
      "57 known locations, each sized, labelled SAFE, SLOW, STUTTER or BY HAND, and explained with what deleting it costs.",
      "Purge finds build artefacts on every drive: node_modules, target, .venv, bin and obj, Unity Library and more.",
      "Dry run takes every decision a real run would, and deletes nothing.",
      "A journal of every run and an Undo that puts a whole run back where it came from.",
    ],
    notes: [
      {
        title: "A guard with no override",
        body: "SSH and cloud keys, password vaults, crypto wallets, mail, game saves, virtual-machine disks and Windows itself are refused outright, whatever is ticked.",
      },
      {
        title: "A second look",
        body: "Before removing a folder you pointed at, Burrow looks inside for private keys, .env files and Git repositories, and checks whether it syncs to the cloud, where a delete is a delete on every device.",
      },
      {
        title: "The Recycle Bin, honestly",
        body: "Windows silently hard-deletes anything too big for its bin. Burrow checks first, leaves those items in place and names each one. It never falls back to a permanent delete behind your back.",
      },
      {
        title: "Proof, not a progress bar",
        body: "Every target is measured again after cleaning. Anything that did not shrink is named, with the reason.",
      },
      {
        title: "Two runtimes, one suite",
        body: "Pester 5 tests run on both Windows PowerShell 5.1 and PowerShell 7, linted with PSScriptAnalyzer in CI.",
      },
    ],
    stats: [
      { value: "57", label: "known cache locations" },
      { value: "7", label: "tabs" },
      { value: "2", label: "PowerShell runtimes tested" },
      { value: "0", label: "things to install" },
    ],
    stack: ["PowerShell", "WPF", "XAML", "Pester", "PSScriptAnalyzer", "GitHub Actions"],
    links: [
      { label: "Source", href: gh("Burrow"), kind: "source" },
      { label: "Download", href: `${gh("Burrow")}/releases/latest`, kind: "download" },
    ],
    repo: "Burrow",
    color: "#3349ff",
    cover: { src: "/projects/burrow/clean.png", label: "Clean", alt: "Burrow's Clean tab: caches labelled SAFE or SLOW with their sizes and what deleting each costs", width: 1748, height: 1174, layout: "window" },
    gallery: [
      { src: "/projects/burrow/explore.png", label: "Explore", alt: "The Explore tab walking a drive largest-first", width: 1748, height: 1174 },
      { src: "/projects/burrow/hover.png", label: "Every row explains itself", alt: "Hovering a row explains what it is and what deleting it costs", width: 1748, height: 1174 },
    ],
  },
  {
    slug: "lathe",
    featured: true,
    name: "Lathe",
    tagline: "Offline file converter",
    file: "lathe.go",
    kind: "Desktop app",
    year: 2026,
    status: "Released · v1.0",
    role: "Solo: design, engineering, packaging",
    pitch: ["Convert, compress and read files.", "Nothing leaves your machine."],
    summary:
      "A desktop app for 27 everyday file tasks (PDF, images, OCR, Office documents, audio and video) that runs entirely offline. iLovePDF, except your files never leave the computer.",
    problem:
      "The files people convert are usually the sensitive ones: IDs, payslips, signed forms. Online converters ask you to upload them to a stranger's server, then cap the size, watermark the result and meter you by the day.",
    built: [
      "27 tasks as cards. Drop a file and the grid filters itself to what you can do with that file.",
      "Every task screen has the file attached, at most three options with sensible defaults, and one button carrying a verb.",
      "Tiered dependencies: an 18.1 MB download, with FFmpeg, Tesseract and Ghostscript fetched or detected only the first time a task needs them.",
      "A command-line interface over the same task registry: output paths on stdout, progress on stderr.",
      "Builds for Windows, macOS and Linux from one codebase.",
    ],
    notes: [
      {
        title: "Privacy is a test, not a promise",
        body: "No package outside internal/deps and internal/update may import network code, and the whole conversion suite runs in CI with outbound access blocked.",
      },
      {
        title: "Inputs are never touched",
        body: "Every output is written to a temp file beside its destination and atomically renamed, so a crash mid-conversion cannot damage the original.",
      },
      {
        title: "Compression that actually compresses",
        body: "A lossless pass reports a scanned PDF as already optimal, which is true and useless. Lathe re-encodes the images inside; if Ghostscript is installed it runs both paths and keeps the smaller file.",
      },
      {
        title: "Errors in plain words",
        body: "No engine error reaches the user untranslated. “exit status 137” is not a message.",
      },
      {
        title: "One entry per task",
        body: "Adding a task means one registry entry and teaching one engine to handle it. The interface and the CLI pick it up automatically.",
      },
    ],
    stats: [
      { value: "479 ms", label: "cold start" },
      { value: "31.8 MB", label: "idle memory" },
      { value: "87%", label: "smaller scanned PDF" },
      { value: "18.1 MB", label: "download" },
    ],
    stack: ["Go", "Wails", "React", "TypeScript", "pdfcpu", "Tesseract", "FFmpeg", "LibreOffice", "Docker", "GitHub Actions"],
    links: [
      { label: "Source", href: gh("Lathe"), kind: "source" },
      { label: "Download", href: `${gh("Lathe")}/releases/latest`, kind: "download" },
    ],
    repo: "Lathe",
    color: "#ffe500",
    cover: { src: "/projects/lathe/home.png", label: "Home", alt: "Lathe's home screen: a grid of PDF tasks under the line “Nothing leaves this machine.”", width: 1900, height: 1150, layout: "window" },
    gallery: [
      { src: "/projects/lathe/filtered.png", label: "Drop a file, the grid filters", alt: "Dropping a file filters the task grid to what that file supports", width: 1900, height: 1150 },
      { src: "/projects/lathe/task.png", label: "One task, three options", alt: "The Compress PDF task screen with three quality options", width: 1900, height: 1150 },
      { src: "/projects/lathe/result.png", label: "Done, with the size saved", alt: "A finished conversion with the size saved", width: 1900, height: 1150 },
    ],
  },
];

export const featuredProjects = projects.filter((p) => p.featured);

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function getAdjacentProject(slug: string): Project {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}

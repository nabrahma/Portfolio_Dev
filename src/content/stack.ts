/**
 * Tech stack, grouped. `icon` is a simple-icons export name; leave it out
 * and the chip shows a monogram instead.
 */
import type { BrandIconName } from "@/lib/brand-icons";

export type Tool = { name: string; href: string; icon?: BrandIconName };

export const stack: { group: string; tools: Tool[] }[] = [
  {
    group: "Languages",
    tools: [
      { name: "TypeScript", href: "https://www.typescriptlang.org", icon: "siTypescript" },
      { name: "Go", href: "https://go.dev", icon: "siGo" },
      { name: "Python", href: "https://www.python.org", icon: "siPython" },
      { name: "C++", href: "https://isocpp.org", icon: "siCplusplus" },
      { name: "C#", href: "https://learn.microsoft.com/dotnet/csharp/" },
      { name: "PowerShell", href: "https://learn.microsoft.com/powershell/" },
      { name: "SQL", href: "https://www.postgresql.org/docs/current/sql.html", icon: "siPostgresql" },
    ],
  },
  {
    group: "Frontend",
    tools: [
      { name: "React", href: "https://react.dev", icon: "siReact" },
      { name: "Next.js", href: "https://nextjs.org", icon: "siNextdotjs" },
      { name: "Vite", href: "https://vite.dev", icon: "siVite" },
      { name: "Tailwind CSS", href: "https://tailwindcss.com", icon: "siTailwindcss" },
      { name: "Svelte", href: "https://svelte.dev", icon: "siSvelte" },
      { name: "Wails", href: "https://wails.io", icon: "siWails" },
    ],
  },
  {
    group: "Backend & data",
    tools: [
      { name: "Node.js", href: "https://nodejs.org", icon: "siNodedotjs" },
      { name: "Express", href: "https://expressjs.com", icon: "siExpress" },
      { name: "PostgreSQL", href: "https://www.postgresql.org", icon: "siPostgresql" },
      { name: "Prisma", href: "https://www.prisma.io", icon: "siPrisma" },
      { name: "Supabase", href: "https://supabase.com", icon: "siSupabase" },
      { name: "Redis", href: "https://redis.io", icon: "siRedis" },
      { name: "asyncio", href: "https://docs.python.org/3/library/asyncio.html", icon: "siPython" },
    ],
  },
  {
    group: "Infra & tooling",
    tools: [
      { name: "Docker", href: "https://www.docker.com", icon: "siDocker" },
      { name: "Kubernetes", href: "https://kubernetes.io", icon: "siKubernetes" },
      { name: "GitHub Actions", href: "https://github.com/features/actions", icon: "siGithubactions" },
      { name: "Git", href: "https://git-scm.com", icon: "siGit" },
      { name: "pytest", href: "https://pytest.org", icon: "siPytest" },
      { name: "FFmpeg", href: "https://ffmpeg.org", icon: "siFfmpeg" },
      { name: "Vercel", href: "https://vercel.com", icon: "siVercel" },
    ],
  },
];

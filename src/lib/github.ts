import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { site } from "@/content/site";

/**
 * GitHub data for the Activity section and the desk.
 *
 * Both functions are cached ("use cache") and refreshed hourly, so the page
 * stays static and GitHub is asked at most once an hour. Every failure
 * resolves to null and the UI falls back to a plain link: a rate limit
 * must never break the portfolio.
 *
 * Set GITHUB_TOKEN (a fine-grained token with no scopes is enough) to use
 * the official GraphQL API; without it a public mirror is used.
 */

export type ContributionDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };
export type ContributionCalendar = { total: number; days: ContributionDay[] };

export type LatestCommit = {
  repo: string;
  repoUrl: string;
  message: string;
  sha: string;
  url: string;
  date: string;
};

const TIMEOUT_MS = 6000;

function headers(): HeadersInit {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "portfolio-site",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

const LEVELS: Record<string, ContributionDay["level"]> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

async function fromGraphQL(token: string, login: string): Promise<ContributionCalendar> {
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
    totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...headers(), Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL ${res.status}`);
  const json = await res.json();
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) throw new Error("GitHub GraphQL: no calendar");
  const days: ContributionDay[] = cal.weeks.flatMap(
    (w: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }) =>
      w.contributionDays.map((d) => ({
        date: d.date,
        count: d.contributionCount,
        level: LEVELS[d.contributionLevel] ?? 0,
      })),
  );
  return { total: cal.totalContributions, days };
}

async function fromMirror(login: string): Promise<ContributionCalendar> {
  const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${login}?y=last`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`contributions mirror ${res.status}`);
  const json = (await res.json()) as {
    total?: { lastYear?: number };
    contributions?: ContributionDay[];
  };
  if (!json.contributions?.length) throw new Error("contributions mirror: empty");
  const days = json.contributions;
  return { total: json.total?.lastYear ?? days.reduce((n, d) => n + d.count, 0), days };
}

export async function getContributions(): Promise<ContributionCalendar | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("github");

  const login = site.github.username;
  const token = process.env.GITHUB_TOKEN;
  try {
    return token ? await fromGraphQL(token, login) : await fromMirror(login);
  } catch (error) {
    console.warn("[github] contributions unavailable:", (error as Error).message);
    return null;
  }
}

export async function getLatestCommit(): Promise<LatestCommit | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("github");

  const login = site.github.username;
  const url = `https://api.github.com/search/commits?q=author:${login}+is:public&sort=author-date&order=desc&per_page=1`;
  try {
    const res = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`GitHub search ${res.status}`);
    const json = await res.json();
    const item = json?.items?.[0];
    if (!item) return null;
    return {
      repo: item.repository.full_name as string,
      repoUrl: item.repository.html_url as string,
      message: String(item.commit.message).split("\n")[0],
      sha: String(item.sha).slice(0, 7),
      url: item.html_url as string,
      date: item.commit.author?.date ?? item.commit.committer?.date,
    };
  } catch (error) {
    console.warn("[github] latest commit unavailable:", (error as Error).message);
    return null;
  }
}

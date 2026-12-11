/**
 * Merged pull requests to projects maintained by other people.
 * Refresh with:
 *   gh search prs --author nabrahma --merged --limit 100
 */

export type PullRequest = { title: string; url: string; merged: string };

export type Contribution = {
  repo: string;
  org: string;
  url: string;
  about: string;
  language: string;
  /** What the work was, in one line. */
  summary: string;
  prs: PullRequest[];
};

export const contributions: Contribution[] = [
  {
    repo: "kthena",
    org: "volcano-sh",
    url: "https://github.com/volcano-sh/kthena",
    about: "Volcano's Kubernetes-native LLM serving platform",
    language: "Go",
    summary:
      "Performance and correctness work in the request router: lock contention, bounded concurrency, allocation-free scoring, and honouring traffic-policy timeouts.",
    prs: [
      { title: "router: size the TopNPodInfos result slices up front", url: "https://github.com/volcano-sh/kthena/pull/1702", merged: "2026-09-15" },
      { title: "fix(helm): read the Redis password from the key the Secret actually has", url: "https://github.com/volcano-sh/kthena/pull/1683", merged: "2026-08-24" },
      { title: "router: honor ModelServer trafficPolicy timeout", url: "https://github.com/volcano-sh/kthena/pull/1603", merged: "2026-08-18" },
      { title: "router: drop the per-block intersection map in kvcache scoring", url: "https://github.com/volcano-sh/kthena/pull/1649", merged: "2026-08-18" },
      { title: "docs: document the kvcache-aware tokenizer port arguments", url: "https://github.com/volcano-sh/kthena/pull/1647", merged: "2026-08-18" },
      { title: "router: size the prefix-cache hash result up front", url: "https://github.com/volcano-sh/kthena/pull/1628", merged: "2026-08-17" },
      { title: "router: size score result maps and drop an intermediate map", url: "https://github.com/volcano-sh/kthena/pull/1592", merged: "2026-08-13" },
      { title: "router: skip score debug logging work when V(4) is off", url: "https://github.com/volcano-sh/kthena/pull/1562", merged: "2026-08-11" },
      { title: "router: compile ModelRoute regex matchers once", url: "https://github.com/volcano-sh/kthena/pull/1530", merged: "2026-08-11" },
      { title: "build: support repo paths containing spaces", url: "https://github.com/volcano-sh/kthena/pull/1520", merged: "2026-08-10" },
      { title: "fix(router): eliminate lock contention in token tracker reads", url: "https://github.com/volcano-sh/kthena/pull/1297", merged: "2026-07-08" },
      { title: "fix: parallelize pod metrics scraping loop with bounded concurrency", url: "https://github.com/volcano-sh/kthena/pull/1255", merged: "2026-06-30" },
      { title: "feat: comprehensive upgrade to Go 1.26.4", url: "https://github.com/volcano-sh/kthena/pull/1244", merged: "2026-06-23" },
      { title: "fix: remove unnecessary goroutine in ModelPrefixStore LRU eviction callback", url: "https://github.com/volcano-sh/kthena/pull/1243", merged: "2026-06-23" },
    ],
  },
  {
    repo: "openfoodfacts-explorer",
    org: "openfoodfacts",
    url: "https://github.com/openfoodfacts/openfoodfacts-explorer",
    about: "Open Food Facts' web explorer for the world's food database",
    language: "Svelte",
    summary:
      "Responsive layout and accessibility fixes across the home, product and compare pages, plus a translation-key bug.",
    prs: [
      { title: "fix(compare): correct translation keys to match en-US.json", url: "https://github.com/openfoodfacts/openfoodfacts-explorer/pull/1057", merged: "2026-03-01" },
      { title: "fix(ui): polish compare page button styles, text color, and table overflow", url: "https://github.com/openfoodfacts/openfoodfacts-explorer/pull/1018", merged: "2026-02-28" },
      { title: "fix(ui): make top loading bar span full width on desktop", url: "https://github.com/openfoodfacts/openfoodfacts-explorer/pull/952", merged: "2026-02-23" },
      { title: "fix(ui): improve product header hierarchy and fix mobile alignment/text overflow", url: "https://github.com/openfoodfacts/openfoodfacts-explorer/pull/897", merged: "2026-02-06" },
      { title: "fix(ui): optimize home page structure and accessibility", url: "https://github.com/openfoodfacts/openfoodfacts-explorer/pull/889", merged: "2026-02-01" },
      { title: "fix(ui): auto-close mobile menu and align folksonomy search", url: "https://github.com/openfoodfacts/openfoodfacts-explorer/pull/884", merged: "2026-01-23" },
      { title: "fix(ui): improve home page responsiveness on mobile and tablet", url: "https://github.com/openfoodfacts/openfoodfacts-explorer/pull/882", merged: "2026-01-21" },
      { title: "fix(ui): align search bar and scan button on mobile", url: "https://github.com/openfoodfacts/openfoodfacts-explorer/pull/881", merged: "2026-01-19" },
    ],
  },
  {
    repo: "headlamp",
    org: "kubernetes-sigs",
    url: "https://github.com/kubernetes-sigs/headlamp",
    about: "The Kubernetes web UI from Kubernetes SIG UI",
    language: "TypeScript",
    summary: "Fixed a rules-of-hooks violation in the RestartButton component.",
    prs: [
      { title: "frontend: RestartButton: Fix react-hooks/rules-of-hooks", url: "https://github.com/kubernetes-sigs/headlamp/pull/6066", merged: "2026-06-23" },
    ],
  },
];

export const mergedPrCount = contributions.reduce((n, c) => n + c.prs.length, 0);

export const allMergedPrsUrl =
  "https://github.com/pulls?q=is%3Apr+author%3Anabrahma+is%3Amerged+-user%3Anabrahma";

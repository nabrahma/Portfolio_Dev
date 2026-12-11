export type Role = {
  title: string;
  org: string;
  place: string;
  type: string;
  start: string;
  end: string;
  summary: string;
  bullets: string[];
};

export const roles: Role[] = [
  {
    title: "Open-source contributor",
    org: "Volcano (kthena)",
    place: "Remote",
    type: "Open source",
    start: "Jun 2026",
    end: "Sep 2026",
    summary: "14 merged pull requests in Go, mostly in the request path of kthena's LLM router.",
    bullets: [
      "Removed lock contention from token-tracker reads and parallelised pod-metrics scraping with bounded concurrency.",
      "Cut per-request allocations in scoring: regex matchers compiled once, result maps and slices sized up front.",
      "Made the router honour ModelServer traffic-policy timeouts and fixed a Helm chart reading the wrong Secret key.",
    ],
  },
  {
    title: "Product Design Intern",
    org: "Hygge Energy",
    place: "Remote",
    type: "Internship",
    start: "Nov 2025",
    end: "Jan 2026",
    summary: "Sustainable energy management.",
    bullets: [
      "Designed user flows, wireframes and dashboard screens that present energy data.",
      "Refined the mobile app's interactions for clarity and consistency across its screens.",
    ],
  },
  {
    title: "UI/UX Designer",
    org: "Infotsav, ABV-IIITM",
    place: "On campus",
    type: "Campus",
    start: "2024",
    end: "2025",
    summary: "The institute's technology and cultural festival.",
    bullets: [
      "Led the 2025 website redesign for usability, accessibility and visual consistency, after designing components and layouts for the 2024 site.",
    ],
  },
];

export const education = {
  degree: "Integrated B.Tech (IT) + MBA",
  school: "ABV-IIITM Gwalior",
  schoolFull: "Atal Bihari Vajpayee Indian Institute of Information Technology and Management",
  place: "India",
  start: "2023",
  end: "2028",
  note: "Five-year dual degree in information technology and management.",
};

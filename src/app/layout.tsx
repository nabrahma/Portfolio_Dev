import type { Metadata, Viewport } from "next";
import { Architects_Daughter, Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { CommandMenu } from "@/components/command-menu";
import { Dock } from "@/components/layout/dock";
import { BottomBlur } from "@/components/layout/page-shell";
import { Blueprint } from "@/components/layout/blueprint";
import { WorldLayers } from "@/components/layout/world-mode";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { themeScript } from "@/components/ui/theme";
import { site } from "@/content/site";
import { buildCommands } from "@/lib/commands";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });
// The hand-lettered face of # mode (the lo-fi sketch). Not preloaded: it downloads only when # is turned on.
const sketch = Architects_Daughter({ weight: "400", variable: "--font-sketch", subsets: ["latin"], display: "swap", preload: false });
const departure = localFont({
  src: "../fonts/DepartureMono-Regular.woff2",
  variable: "--font-departure",
  display: "swap",
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}: ${site.role}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  keywords: ["software engineer", "Go", "TypeScript", "Python", "open source", "kthena", "portfolio", site.name],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: site.url,
    siteName: site.name,
    title: `${site.name}: ${site.role}`,
    description: site.description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name}: ${site.role}`,
    description: site.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  // Dark by default for everyone, whatever the system setting.
  themeColor: "#111110",
  colorScheme: "dark light",
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  url: site.url,
  email: `mailto:${site.email}`,
  address: { "@type": "PostalAddress", addressCountry: "IN" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "ABV-IIITM Gwalior" },
  sameAs: ["https://github.com/nabrahma", "https://www.linkedin.com/in/nabaskar/"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${geistSans.variable} ${geistMono.variable} ${departure.variable} ${sketch.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="min-h-dvh overflow-x-hidden bg-background text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:shadow-card"
        >
          Skip to main content
        </a>
        <WorldLayers />
        <SmoothScroll>
          {children}
          <CommandMenu items={buildCommands()} />
          <Dock />
          <BottomBlur />
          <Blueprint />
        </SmoothScroll>
      </body>
    </html>
  );
}

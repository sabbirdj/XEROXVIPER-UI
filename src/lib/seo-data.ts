export interface FaqEntry {
  question: string;
  answer: string;
}

export const SEO_FAQS: FaqEntry[] = [
  {
    question: "What is xeroxviper.tech?",
    answer:
      "xeroxviper.tech is an interactive dark glass and bento UI showcase built with Next.js App Router and TypeScript. It demonstrates layered frosted-glass widgets, real-time component states, and a Vercel-optimized backend.",
  },
  {
    question: "How is the xeroxviper.tech backend optimized for Vercel?",
    answer:
      "All public pages are statically pre-rendered for instant edge delivery, while dynamic API endpoints run on lightweight Edge isolates with Stale-While-Revalidate (SWR) caching, SHA-256 ETag 304 negotiation, and sliding-window rate limiting.",
  },
  {
    question: "Are the UI widgets on xeroxviper.tech interactive?",
    answer:
      "Yes. Visitors can switch live accent color themes, change analytics timeframes, play and scrub the media player, cycle task board statuses, toggle protection switches, preview component states, and run a live backend speed test.",
  },
  {
    question: "How does xeroxviper.tech achieve fast Core Web Vitals and SEO performance?",
    answer:
      "The site uses static HTML pre-rendering, self-hosted Google Fonts via next/font with zero layout shift, semantic HTML5 landmarks, dynamic XML sitemaps, OpenGraph images, and Schema.org JSON-LD structured data.",
  },
];

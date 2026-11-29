import React from "react";
import { ShowcaseApp } from "../components/ShowcaseApp";
import { SEO_FAQS } from "../lib/seo-data";

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://xeroxviper.tech/#website",
      url: "https://xeroxviper.tech/",
      name: "xeroxviper.tech",
      description:
        "Interactive dark glass and bento UI showcase powered by a fast, edge-cached Vercel backend.",
      inLanguage: "en-US",
    },
    {
      "@type": "WebApplication",
      "@id": "https://xeroxviper.tech/#app",
      name: "xeroxviper.tech Interactive UI Playground",
      url: "https://xeroxviper.tech/",
      applicationCategory: "DesignApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and modern CSS backdrop-filter support.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@type": "FAQPage",
      "@id": "https://xeroxviper.tech/#faq",
      mainEntity: SEO_FAQS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <ShowcaseApp />
    </>
  );
}

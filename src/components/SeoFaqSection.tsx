import React from "react";
import { SEO_FAQS } from "../lib/seo-data";

export function SeoFaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="scroll-mt-24 space-y-6"
    >
      <div className="mx-auto max-w-3xl text-center">
        <span className="accent-text text-xs font-semibold uppercase tracking-widest">
          Architecture &amp; FAQ
        </span>
        <h2
          id="faq-heading"
          className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl"
        >
          Frequently Asked Questions
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          How xeroxviper.tech combines interactive UI design with fast Vercel Edge performance.
        </p>
      </div>

      <dl className="mx-auto grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-2">
        {SEO_FAQS.map((item) => (
          <div key={item.question} className="glass-card rounded-3xl p-6">
            <dt className="font-display text-base font-bold text-white">
              {item.question}
            </dt>
            <dd className="mt-2 text-sm leading-relaxed text-slate-400">
              {item.answer}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

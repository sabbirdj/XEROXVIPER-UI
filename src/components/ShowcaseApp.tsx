"use client";

import React, { useEffect, useState } from "react";
import { ArrowDownRight, Layers, Sparkles, Zap } from "lucide-react";
import { Navbar, type AccentTheme } from "./Navbar";
import { BentoShowcase } from "./BentoShowcase";
import { ComponentStateLab } from "./ComponentStateLab";
import { VercelSpeedBadge } from "./VercelSpeedBadge";
import { SeoFaqSection } from "./SeoFaqSection";
import { ContactCard } from "./ContactCard";

export function ShowcaseApp() {
  const [accent, setAccent] = useState<AccentTheme>("cyan");
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [responseMs, setResponseMs] = useState<number | null>(null);
  const [glassDepth, setGlassDepth] = useState<"layered" | "flat">("layered");

  useEffect(() => {
    document.documentElement.setAttribute("data-accent", accent);
  }, [accent]);

  useEffect(() => {
    let active = true;
    const ping = async () => {
      const t0 = performance.now();
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        const ms = Number((performance.now() - t0).toFixed(1));
        if (active) {
          setBackendOnline(res.ok);
          setResponseMs(ms);
        }
      } catch {
        if (active) setBackendOnline(false);
      }
    };
    ping();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div id="top" className="relative min-h-screen overflow-x-hidden bg-[#06080f]">
      {/* Subtle Ambient Background Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 -top-40 z-0 flex justify-center overflow-hidden"
      >
        <div
          style={{
            background:
              "radial-gradient(circle at center, var(--accent-glow) 0%, rgba(15,23,42,0) 68%)",
          }}
          className="h-[520px] w-[960px] blur-3xl transition-all duration-500"
        />
      </div>

      <Navbar
        accent={accent}
        onChangeAccent={setAccent}
        backendOnline={backendOnline}
        responseMs={responseMs}
      />

      <main
        id="main-content"
        className="relative z-10 mx-auto max-w-7xl space-y-20 px-4 py-12 sm:px-6 sm:py-16"
      >
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-200">
              <Sparkles className="accent-text h-3.5 w-3.5" />
              <span>xeroxviper.tech · Dark Glass UI Showcase</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Intricate glass UI, built to interact with.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
              Welcome to <span className="font-semibold text-white">xeroxviper.tech</span> — an
              interactive playground of layered dark-glass bento widgets, responsive component
              states, and live accent themes powered by a fast Vercel backend.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#showcase"
                className="accent-bg inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg transition-transform hover:scale-[1.02]"
              >
                <span>Explore Widgets</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>
              <a
                href="#speed"
                className="glass-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white/25"
              >
                <Zap className="accent-text h-4 w-4" />
                <span>Test Vercel Speed</span>
              </a>
            </div>
          </div>

          {/* Right Layered Floating Glass Showcase Stack */}
          <div className="lg:col-span-6">
            <div className="glass-card rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2.5">
                  <Layers className="accent-text h-4 w-4" />
                  <span className="text-sm font-semibold text-white">Live Theme Preview</span>
                </div>
                <div className="glass-pill flex rounded-full p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setGlassDepth("layered")}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${
                      glassDepth === "layered" ? "bg-white text-slate-950" : "text-slate-300"
                    }`}
                  >
                    Layered
                  </button>
                  <button
                    type="button"
                    onClick={() => setGlassDepth("flat")}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${
                      glassDepth === "flat" ? "bg-white text-slate-950" : "text-slate-300"
                    }`}
                  >
                    Minimal
                  </button>
                </div>
              </div>

              {/* Nested Interactive Preview Cards */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div
                  className={`glass-subcard rounded-2xl p-4 transition-transform duration-300 ${
                    glassDepth === "layered" ? "sm:-translate-y-1 shadow-xl" : ""
                  }`}
                >
                  <div className="text-xs text-slate-400">Active Theme</div>
                  <div className="font-display mt-1 text-xl font-bold capitalize text-white">
                    {accent} Glass
                  </div>
                  <div className="mt-3 flex gap-2">
                    {(["cyan", "emerald", "amber"] as AccentTheme[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAccent(c)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                          accent === c
                            ? "accent-bg text-slate-950"
                            : "glass-pill text-slate-300 hover:text-white"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className={`glass-subcard rounded-2xl p-4 transition-transform duration-300 ${
                    glassDepth === "layered" ? "sm:translate-y-1 shadow-xl" : ""
                  }`}
                >
                  <div className="text-xs text-slate-400">Vercel Backend</div>
                  <div className="font-display mt-1 text-xl font-bold text-emerald-400">
                    {backendOnline ? "Online" : "Ready"}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {responseMs !== null
                      ? `Responded in ${responseMs} ms with edge caching.`
                      : "Static shell + Edge API routes active."}
                  </p>
                </div>
              </div>

              <div className="glass-subcard mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs text-slate-300">
                <span>Try the accent colors above or scroll to play with 6 bento widgets</span>
                <span className="accent-text font-semibold">Interactive ↓</span>
              </div>
            </div>
          </div>
        </section>

        {/* BENTO SHOWCASE */}
        <BentoShowcase />

        {/* COMPONENT STATE LAB */}
        <ComponentStateLab />

        {/* VERCEL SPEED CHECK */}
        <VercelSpeedBadge initialOnline={backendOnline} initialMs={responseMs} />

        {/* FAQ SECTION */}
        <SeoFaqSection />

        {/* CONTACT FORM */}
        <ContactCard />
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 mt-16 border-t border-white/[0.08] bg-[#06080f]/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-400 sm:px-6">
          <div>
            <span className="font-semibold text-white">xeroxviper.tech</span> · Dark Glass &amp;
            Bento UI Showcase · Running on Vercel
          </div>
          <div className="flex gap-5">
            <a href="#showcase" className="hover:text-white">
              Widgets
            </a>
            <a href="#components" className="hover:text-white">
              Components
            </a>
            <a href="#speed" className="hover:text-white">
              Speed Check
            </a>
            <a href="#faq" className="hover:text-white">
              FAQ
            </a>
            <a href="#contact" className="hover:text-white">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

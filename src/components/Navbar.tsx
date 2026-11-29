"use client";

import React from "react";
import { ViperLogo } from "./ViperLogo";

export type AccentTheme = "cyan" | "emerald" | "amber";

interface NavbarProps {
  accent: AccentTheme;
  onChangeAccent: (accent: AccentTheme) => void;
  backendOnline: boolean | null;
  responseMs: number | null;
}

const LINKS = [
  { href: "#showcase", label: "Widgets" },
  { href: "#components", label: "Components" },
  { href: "#speed", label: "Speed Check" },
  { href: "#contact", label: "Contact" },
];

const ACCENTS: { id: AccentTheme; label: string; color: string }[] = [
  { id: "cyan", label: "Cyan theme", color: "#38bdf8" },
  { id: "emerald", label: "Emerald theme", color: "#34d399" },
  { id: "amber", label: "Amber theme", color: "#fb923c" },
];

export function Navbar({
  accent,
  onChangeAccent,
  backendOnline,
  responseMs,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#06080f]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <a
          href="#top"
          className="flex min-w-0 items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <ViperLogo className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-bold tracking-tight text-white sm:text-base">
              xeroxviper<span className="accent-text">.tech</span>
            </div>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Theme Switcher + Status */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Live Accent Switcher */}
          <div
            role="group"
            aria-label="Accent color theme"
            className="glass-pill flex items-center gap-1.5 rounded-full px-2.5 py-1.5"
          >
            {ACCENTS.map((item) => {
              const active = accent === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeAccent(item.id)}
                  aria-label={item.label}
                  aria-pressed={active}
                  style={{ backgroundColor: item.color }}
                  className={`h-3.5 w-3.5 rounded-full transition-transform ${
                    active
                      ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0b101d]"
                      : "opacity-60 hover:opacity-100"
                  }`}
                />
              );
            })}
          </div>

          {/* Simple Vercel Status Pill */}
          <a
            href="#speed"
            className="glass-pill hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 sm:flex"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendOnline === true
                  ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                  : backendOnline === false
                    ? "bg-rose-400"
                    : "bg-slate-400"
              }`}
            />
            <span>
              {backendOnline === true
                ? `Vercel ${responseMs !== null ? `· ${responseMs}ms` : "Online"}`
                : "Checking..."}
            </span>
          </a>
        </div>
      </div>
    </header>
  );
}

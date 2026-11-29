"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Rocket,
  Search,
  UploadCloud,
} from "lucide-react";

type DemoKind = "search" | "upload" | "checkout" | "deploy";
type UiState = "default" | "loading" | "success" | "error";

const DEMOS: { id: DemoKind; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "search", label: "Smart Search", icon: Search },
  { id: "upload", label: "Cloud Upload", icon: UploadCloud },
  { id: "checkout", label: "Card Payment", icon: CreditCard },
  { id: "deploy", label: "Deploy Status", icon: Rocket },
];

const STATES: { id: UiState; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "loading", label: "Loading" },
  { id: "success", label: "Success" },
  { id: "error", label: "Error" },
];

export function ComponentStateLab() {
  const [demo, setDemo] = useState<DemoKind>("upload");
  const [uiState, setUiState] = useState<UiState>("default");

  return (
    <section id="components" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="accent-text text-xs font-semibold uppercase tracking-widest">
            Component State Lab
          </span>
          <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            See how polished UI handles every state
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-400">
          Pick any UI component on the left and switch between Default, Loading, Success, and Error
          states.
        </p>
      </div>

      <div className="glass-card grid grid-cols-1 gap-6 rounded-3xl p-6 lg:grid-cols-12">
        {/* Selector Column */}
        <div className="space-y-5 lg:col-span-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              1. Choose Component
            </div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              {DEMOS.map((item) => {
                const Icon = item.icon;
                const active = demo === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDemo(item.id)}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                      active
                        ? "accent-border accent-soft-bg text-white"
                        : "glass-subcard text-slate-300 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? "accent-text" : "text-slate-400"}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              2. Preview State
            </div>
            <div className="grid grid-cols-2 gap-2">
              {STATES.map((st) => {
                const active = uiState === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setUiState(st.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                      active
                        ? "bg-white text-slate-950"
                        : "glass-pill text-slate-300 hover:text-white"
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Stage */}
        <div className="glass-subcard flex min-h-[290px] items-center justify-center rounded-2xl p-6 lg:col-span-8">
          <div className="w-full max-w-md">
            {demo === "upload" && (
              <div className="glass-card rounded-2xl p-6 text-center">
                {uiState === "default" && (
                  <div className="space-y-3">
                    <div className="accent-soft-bg mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
                      <UploadCloud className="accent-text h-6 w-6" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Drop your design file here
                    </h3>
                    <p className="text-xs text-slate-400">PNG, SVG, or Figma export up to 25 MB</p>
                    <button
                      type="button"
                      onClick={() => setUiState("loading")}
                      className="accent-bg mt-2 rounded-full px-5 py-2 text-xs font-semibold text-slate-950"
                    >
                      Simulate Upload
                    </button>
                  </div>
                )}
                {uiState === "loading" && (
                  <div className="space-y-3">
                    <Loader2 className="accent-text mx-auto h-8 w-8 animate-spin" />
                    <h3 className="font-display text-base font-semibold text-white">
                      Uploading xeroxviper-hero.png...
                    </h3>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="accent-bg h-full w-2/3 rounded-full" />
                    </div>
                    <p className="text-xs text-slate-400">68% complete · 1.2 MB remaining</p>
                  </div>
                )}
                {uiState === "success" && (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15">
                      <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-white">
                      File uploaded & optimized
                    </h3>
                    <p className="text-xs text-slate-400">
                      Saved to Edge CDN · Ready to share
                    </p>
                  </div>
                )}
                {uiState === "error" && (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15">
                      <AlertCircle className="h-6 w-6 text-rose-400" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-white">
                      File exceeds 25 MB limit
                    </h3>
                    <p className="text-xs text-slate-400">
                      Compress the asset or choose a smaller file.
                    </p>
                  </div>
                )}
              </div>
            )}

            {demo === "search" && (
              <div className="glass-card space-y-3 rounded-2xl p-5">
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5">
                  {uiState === "loading" ? (
                    <Loader2 className="accent-text h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="text-sm text-slate-200">
                    {uiState === "error" ? "xyzz_unknown_component" : "dark glass card"}
                  </span>
                </div>
                {uiState === "default" && (
                  <p className="text-xs text-slate-400">
                    Start typing to search 40+ UI templates and widgets...
                  </p>
                )}
                {uiState === "loading" && (
                  <div className="space-y-2">
                    <div className="h-8 animate-pulse rounded-lg bg-white/[0.06]" />
                    <div className="h-8 animate-pulse rounded-lg bg-white/[0.04]" />
                  </div>
                )}
                {uiState === "success" && (
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between rounded-lg bg-white/[0.06] px-3 py-2 text-white">
                      <span>Analytics Bento Card</span>
                      <span className="text-emerald-400">Match</span>
                    </div>
                    <div className="flex justify-between rounded-lg bg-white/[0.04] px-3 py-2 text-slate-300">
                      <span>Glass Media Player</span>
                      <span className="text-emerald-400">Match</span>
                    </div>
                  </div>
                )}
                {uiState === "error" && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                    No matching widgets found. Try searching &quot;glass&quot; or &quot;card&quot;.
                  </div>
                )}
              </div>
            )}

            {demo === "checkout" && (
              <div className="glass-card space-y-4 rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">Pro Studio Plan</span>
                  <span className="font-display text-lg font-bold text-white">$49.00</span>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs text-slate-300">
                  •••• •••• •••• 4242 &nbsp;·&nbsp; 12/28
                </div>
                {uiState === "default" && (
                  <button
                    type="button"
                    onClick={() => setUiState("loading")}
                    className="accent-bg w-full rounded-xl py-2.5 text-xs font-semibold text-slate-950"
                  >
                    Pay $49.00 Now
                  </button>
                )}
                {uiState === "loading" && (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-xs font-medium text-white">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Authorizing card...
                  </div>
                )}
                {uiState === "success" && (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 py-2.5 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Payment Confirmed
                  </div>
                )}
                {uiState === "error" && (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-rose-500/15 py-2.5 text-xs font-semibold text-rose-300">
                    <AlertCircle className="h-4 w-4" />
                    Card declined — please try another card
                  </div>
                )}
              </div>
            )}

            {demo === "deploy" && (
              <div className="glass-card flex items-center justify-between gap-4 rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  {uiState === "loading" && (
                    <Loader2 className="accent-text h-6 w-6 shrink-0 animate-spin" />
                  )}
                  {uiState === "success" && (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
                  )}
                  {uiState === "error" && (
                    <AlertCircle className="h-6 w-6 shrink-0 text-rose-400" />
                  )}
                  {uiState === "default" && (
                    <Rocket className="accent-text h-6 w-6 shrink-0" />
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {uiState === "default" && "Ready to publish xeroxviper.tech"}
                      {uiState === "loading" && "Deploying to Vercel Edge..."}
                      {uiState === "success" && "Live on xeroxviper.tech!"}
                      {uiState === "error" && "Build failed on step 2"}
                    </div>
                    <div className="text-xs text-slate-400">
                      {uiState === "default" && "All checks passed"}
                      {uiState === "loading" && "Distributing across global CDN nodes"}
                      {uiState === "success" && "Available worldwide in 1.2s"}
                      {uiState === "error" && "Check environment variables and retry"}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

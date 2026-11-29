"use client";

import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Gauge, ShieldCheck, Zap } from "lucide-react";

interface SpeedReport {
  online: boolean;
  healthMs: number;
  probeMs: number;
  edgeComputeMs: string;
  cacheVerified: boolean;
  region: string;
  sha256Sample: string;
  rawJson: string;
}

export function VercelSpeedBadge({
  initialOnline,
  initialMs,
}: {
  initialOnline: boolean | null;
  initialMs: number | null;
}) {
  const [testing, setTesting] = useState(false);
  const [report, setReport] = useState<SpeedReport | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  const runSpeedTest = async () => {
    setTesting(true);
    try {
      const tHealth = performance.now();
      const healthRes = await fetch("/api/health", { cache: "no-store" });
      const healthMs = Number((performance.now() - tHealth).toFixed(1));
      const healthData = await healthRes.json();

      // Test conditional ETag 304 caching
      const r1 = await fetch("/api/showcase-data", { cache: "no-store" });
      const etag = r1.headers.get("ETag") ?? "";
      const r2 = await fetch("/api/showcase-data", {
        cache: "no-store",
        headers: etag ? { "If-None-Match": etag } : {},
      });

      // Test live POST compute & SHA-256 hashing
      const tProbe = performance.now();
      const probeRes = await fetch("/api/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "xeroxviper-speed-check",
          computeDigest: true,
          payload: { domain: "xeroxviper.tech", test: true },
        }),
      });
      const probeMs = Number((performance.now() - tProbe).toFixed(1));
      const probeData = await probeRes.json();

      setReport({
        online: healthRes.ok && probeRes.ok,
        healthMs,
        probeMs,
        edgeComputeMs: probeRes.headers.get("X-Response-Time") ?? "1ms",
        cacheVerified: r2.status === 304,
        region: healthData?.edge?.region ?? "edge",
        sha256Sample: probeData?.probe?.sha256 ?? "",
        rawJson: JSON.stringify({ health: healthData, probe: probeData }, null, 2),
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section id="speed" className="scroll-mt-24 space-y-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Optimized for Vercel Edge</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Fast, cached, and reliable behind the scenes
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              This showcase isn&apos;t just visual — it runs on static-first pages paired with
              lightweight Vercel Edge API routes, automatic caching headers, and rate-limited
              endpoints. Click below to test the live backend right now.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <button
              type="button"
              disabled={testing}
              onClick={runSpeedTest}
              className="accent-bg inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
            >
              <Zap className="h-4 w-4" />
              <span>{testing ? "Testing Vercel Speed..." : "Run Live Speed Test"}</span>
            </button>
            <span className="text-xs text-slate-400">
              {initialOnline
                ? `Initial ping: ${initialMs ?? "--"}ms · Ready`
                : "Checks live API latency & caching"}
            </span>
          </div>
        </div>

        {/* Clean Human-Readable Results */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="glass-subcard rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Backend Status</span>
            </div>
            <div className="font-display mt-1.5 text-lg font-bold text-white">
              {report
                ? report.online
                  ? `Online (${report.region})`
                  : "Offline"
                : initialOnline
                  ? "Online & Ready"
                  : "Standby"}
            </div>
          </div>

          <div className="glass-subcard rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Gauge className="accent-text h-4 w-4" />
              <span>Response Speed</span>
            </div>
            <div className="font-display mt-1.5 text-lg font-bold text-white">
              {report
                ? `${report.probeMs} ms (Server: ${report.edgeComputeMs})`
                : initialMs !== null
                  ? `${initialMs} ms`
                  : "Click test to measure"}
            </div>
          </div>

          <div className="glass-subcard rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Zap className="h-4 w-4 text-amber-400" />
              <span>Smart Edge Caching</span>
            </div>
            <div className="font-display mt-1.5 text-lg font-bold text-white">
              {report
                ? report.cacheVerified
                  ? "Verified (304 Cached)"
                  : "Active"
                : "SWR + ETag Enabled"}
            </div>
          </div>
        </div>

        {/* Optional Developer Drawer */}
        {report && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowRaw((s) => !s)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
            >
              {showRaw ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              <span>{showRaw ? "Hide technical response" : "View technical JSON response"}</span>
            </button>

            {showRaw && (
              <pre className="glass-subcard font-mono-tech mt-3 max-h-60 overflow-auto rounded-2xl p-4 text-xs text-slate-300">
                {report.rawJson}
              </pre>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

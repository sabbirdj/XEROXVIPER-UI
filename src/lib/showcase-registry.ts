export type TelemetryMode = "nominal" | "burst" | "failover";

export interface EdgeNodeMetric {
  id: string;
  code: string;
  city: string;
  region: string;
  latencyMs: number;
  cacheHitRatio: number;
  rps: number;
  status: "ONLINE" | "DEGRADED" | "REROUTED";
  loadPct: number;
  coords: { x: number; y: number };
}

export interface ArchitectureLayer {
  id: string;
  index: string;
  name: string;
  runtime: string;
  cachePolicy: string;
  targetTtfb: string;
  summary: string;
  guarantees: string[];
}

export const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    id: "anycast-edge",
    index: "L0",
    name: "Anycast Edge Ingress",
    runtime: "Vercel Global POPs",
    cachePolicy: "HTTP/3 + TLS 1.3 0-RTT",
    targetTtfb: "< 12ms",
    summary:
      "Routes every visitor to the nearest POP over Anycast BGP with automatic TLS termination and Brotli/Zstd compression.",
    guarantees: [
      "Zero DNS round-trip penalty across 35+ edge locations",
      "Strict security headers injected at network boundary",
      "Automatic failover between healthy regional clusters",
    ],
  },
  {
    id: "static-cdn-shell",
    index: "L1",
    name: "Immutable Static Shell",
    runtime: "Next.js App Router SSG",
    cachePolicy: "max-age=31536000, immutable",
    targetTtfb: "< 8ms",
    summary:
      "Pre-rendered HTML shell, self-hosted fonts via next/font, and hashed JS chunks served directly from Edge CDN memory.",
    guarantees: [
      "Zero server compute required for initial page paint",
      "CLS = 0 via pre-computed font metrics and fixed telemetry frames",
      "Automatic code-splitting for interactive modules",
    ],
  },
  {
    id: "edge-isolates",
    index: "L2",
    name: "V8 Edge Compute Isolates",
    runtime: "export const runtime = 'edge'",
    cachePolicy: "no-store / s-maxage=10",
    targetTtfb: "< 18ms",
    summary:
      "Lightweight Web-Standard API handlers running inside V8 isolates with Web Crypto SHA-256 signing and zero cold starts.",
    guarantees: [
      "No Node.js container boot overhead or cold-start spikes",
      "Deterministic JSON validation & bounded payload guards",
      "Sliding-window rate limiting with standard X-RateLimit headers",
    ],
  },
  {
    id: "swr-cache-shield",
    index: "L3",
    name: "SWR & ETag Cache Shield",
    runtime: "Edge Cache + Conditional 304",
    cachePolicy: "s-maxage=60, stale-while-revalidate=300",
    targetTtfb: "< 5ms (HIT)",
    summary:
      "Serves fresh-enough telemetry and registry payloads instantaneously from edge cache while refreshing asynchronously in the background.",
    guarantees: [
      "304 Not Modified ETag negotiation eliminates redundant bytes",
      "Protects compute budget during traffic surges",
      "Zero stale UI lockups via background revalidation",
    ],
  },
];

export const BASE_EDGE_NODES: Omit<EdgeNodeMetric, "latencyMs" | "cacheHitRatio" | "rps" | "status" | "loadPct">[] = [
  { id: "iad1", code: "IAD-01", city: "Washington, D.C.", region: "us-east", coords: { x: 28, y: 38 } },
  { id: "sfo1", code: "SFO-02", city: "San Francisco", region: "us-west", coords: { x: 14, y: 40 } },
  { id: "lhr1", code: "LHR-01", city: "London", region: "eu-west", coords: { x: 47, y: 29 } },
  { id: "fra1", code: "FRA-04", city: "Frankfurt", region: "eu-central", coords: { x: 52, y: 31 } },
  { id: "sin1", code: "SIN-02", city: "Singapore", region: "ap-south", coords: { x: 78, y: 58 } },
  { id: "hnd1", code: "HND-01", city: "Tokyo", region: "ap-northeast", coords: { x: 86, y: 39 } },
  { id: "gru1", code: "GRU-01", city: "São Paulo", region: "sa-east", coords: { x: 34, y: 72 } },
  { id: "syd1", code: "SYD-01", city: "Sydney", region: "ap-southeast", coords: { x: 89, y: 78 } },
];

export function generateTelemetrySnapshot(mode: TelemetryMode, epochSec = Math.floor(Date.now() / 1000)) {
  const wave = Math.sin(epochSec / 5);
  const modeFactor = mode === "burst" ? 2.4 : mode === "failover" ? 1.35 : 1.0;

  const nodes: EdgeNodeMetric[] = BASE_EDGE_NODES.map((node, idx) => {
    const jitter = ((epochSec + idx * 7) % 9) - 4;
    const baseLatency = 8 + idx * 3 + Math.round(wave * 2);
    const isFailoverNode = mode === "failover" && idx === 3; // FRA-04 simulated reroute

    const latencyMs = Math.max(
      4,
      Math.round((baseLatency + jitter) * (mode === "burst" ? 1.25 : isFailoverNode ? 1.8 : 1))
    );
    const rps = Math.round((420 + idx * 85 + ((epochSec * 13 + idx * 29) % 140)) * modeFactor);
    const loadPct = Math.min(
      96,
      Math.max(12, Math.round((24 + idx * 5 + wave * 6) * (mode === "burst" ? 1.85 : isFailoverNode ? 0.4 : 1)))
    );
    const cacheHitRatio = isFailoverNode
      ? 91.4
      : mode === "burst"
        ? Number((98.6 - (idx % 3) * 0.4).toFixed(1))
        : Number((99.4 - (idx % 3) * 0.2).toFixed(1));

    return {
      ...node,
      latencyMs,
      cacheHitRatio,
      rps,
      loadPct,
      status: isFailoverNode ? "REROUTED" : mode === "burst" && loadPct > 84 ? "DEGRADED" : "ONLINE",
    };
  });

  const totalRps = nodes.reduce((acc, n) => acc + n.rps, 0);
  const avgCacheHit = Number(
    (nodes.reduce((acc, n) => acc + n.cacheHitRatio, 0) / nodes.length).toFixed(2)
  );
  const sortedLatencies = [...nodes].map((n) => n.latencyMs).sort((a, b) => a - b);

  // 24-point series for sparkline & waveform visualization
  const throughputSeries = Array.from({ length: 24 }, (_, i) => {
    const t = epochSec - (23 - i) * 2;
    const harmonic = Math.sin(t / 3.5) * 0.14 + Math.cos(t / 7) * 0.08;
    return Math.round(totalRps * (0.88 + harmonic));
  });

  return {
    ok: true,
    domain: "xeroxviper.tech",
    mode,
    sampledAt: new Date(epochSec * 1000).toISOString(),
    summary: {
      totalRps,
      avgCacheHitPct: avgCacheHit,
      p50Ms: sortedLatencies[Math.floor(sortedLatencies.length * 0.5)],
      p95Ms: sortedLatencies[Math.floor(sortedLatencies.length * 0.9)],
      p99Ms: Math.round(sortedLatencies[sortedLatencies.length - 1] * 1.15),
      activePops: nodes.filter((n) => n.status === "ONLINE").length,
      totalPops: nodes.length,
    },
    throughputSeries,
    nodes,
  };
}

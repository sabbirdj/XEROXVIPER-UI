export interface VercelContext {
  requestId: string;
  region: string;
  country: string;
  city: string;
  runtime: "edge";
  clientHash: string;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, BucketEntry>();

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function extractRegionFromVercelId(vercelId: string | null): string {
  if (!vercelId) return "local-dev";
  const parts = vercelId.split("::");
  if (parts.length >= 2 && parts[0]) {
    // Vercel ID format: "<region>::<id>" or "<region1>:<region2>::<id>"
    return parts[0].split(":")[0] || "edge-global";
  }
  return "edge-global";
}

export async function extractVercelContext(headers: Headers): Promise<VercelContext> {
  const vercelId = headers.get("x-vercel-id");
  const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
  const clientDigest = await sha256Hex(forwardedFor);

  return {
    requestId: vercelId ?? crypto.randomUUID(),
    region: extractRegionFromVercelId(vercelId),
    country: headers.get("x-vercel-ip-country") ?? "LOCAL",
    city: decodeHeaderSafe(headers.get("x-vercel-ip-city")) ?? "Edge Sandbox",
    runtime: "edge",
    clientHash: clientDigest.slice(0, 12),
  };
}

function decodeHeaderSafe(value: string | null): string | null {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): RateLimitResult {
  // Periodic pruning so long-lived isolates never accumulate stale keys
  if (rateLimitStore.size > 500) {
    for (const [k, entry] of rateLimitStore.entries()) {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(k);
      }
    }
  }

  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    rateLimitStore.set(key, { count: 1, resetAt });
    return { allowed: true, limit, remaining: limit - 1, resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, limit, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
}

export function buildJsonResponse<T>(
  data: T,
  options: {
    status?: number;
    cacheControl?: string;
    startedAt?: number;
    requestId?: string;
    region?: string;
    extraHeaders?: Record<string, string>;
  } = {}
): Response {
  const {
    status = 200,
    cacheControl = "no-store",
    startedAt = performance.now(),
    requestId = crypto.randomUUID(),
    region = "edge",
    extraHeaders = {},
  } = options;

  const durationMs = Math.max(0.05, Number((performance.now() - startedAt).toFixed(2)));

  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheControl,
      "X-Request-Id": requestId,
      "X-Edge-Region": region,
      "X-Response-Time": `${durationMs}ms`,
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

export function buildErrorResponse(
  code: string,
  message: string,
  status: number,
  options: {
    startedAt?: number;
    requestId?: string;
    region?: string;
    details?: Record<string, string>;
    extraHeaders?: Record<string, string>;
  } = {}
): Response {
  return buildJsonResponse(
    {
      ok: false,
      error: {
        code,
        message,
        ...(options.details ? { details: options.details } : {}),
      },
      meta: {
        requestId: options.requestId ?? crypto.randomUUID(),
        timestamp: new Date().toISOString(),
      },
    },
    {
      status,
      cacheControl: "no-store",
      startedAt: options.startedAt,
      requestId: options.requestId,
      region: options.region,
      extraHeaders: options.extraHeaders,
    }
  );
}

export interface ValidatedProbeInput {
  target: string;
  computeDigest: boolean;
  simulateWorkMs: number;
  payload: unknown;
}

export function validateProbeInput(raw: unknown):
  | { ok: true; value: ValidatedProbeInput }
  | { ok: false; message: string; details: Record<string, string> } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      message: "Request body must be a JSON object.",
      details: { body: "Expected JSON object" },
    };
  }

  const record = raw as Record<string, unknown>;
  const target =
    typeof record.target === "string" && record.target.trim().length > 0
      ? record.target.trim().slice(0, 64)
      : "edge-echo";

  if (!/^[a-zA-Z0-9._:/-]+$/.test(target)) {
    return {
      ok: false,
      message: "Target identifier contains unsupported characters.",
      details: { target: "Use alphanumeric, '.', '_', '-', ':', or '/' only" },
    };
  }

  const computeDigest = record.computeDigest !== false;

  let simulateWorkMs = 0;
  if (record.simulateWorkMs !== undefined) {
    if (typeof record.simulateWorkMs !== "number" || !Number.isFinite(record.simulateWorkMs)) {
      return {
        ok: false,
        message: "simulateWorkMs must be a finite number between 0 and 50.",
        details: { simulateWorkMs: "Expected number 0..50" },
      };
    }
    simulateWorkMs = Math.min(50, Math.max(0, Math.round(record.simulateWorkMs)));
  }

  return {
    ok: true,
    value: {
      target,
      computeDigest,
      simulateWorkMs,
      payload: record.payload ?? { ping: "xeroxviper.tech" },
    },
  };
}

export interface ValidatedDispatchInput {
  name: string;
  email: string;
  channel: "architecture" | "ui-systems" | "edge-ops" | "general";
  message: string;
}

const ALLOWED_CHANNELS = new Set(["architecture", "ui-systems", "edge-ops", "general"]);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateDispatchInput(raw: unknown):
  | { ok: true; value: ValidatedDispatchInput; isHoneypot?: boolean }
  | { ok: false; message: string; details: Record<string, string> } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      message: "Payload must be a JSON object.",
      details: { body: "Expected JSON object" },
    };
  }

  const r = raw as Record<string, unknown>;

  // Honeypot trap: silently accept bot submissions without processing
  if (typeof r.website === "string" && r.website.trim().length > 0) {
    return {
      ok: true,
      isHoneypot: true,
      value: {
        name: "filtered",
        email: "filtered@xeroxviper.tech",
        channel: "general",
        message: "filtered",
      },
    };
  }

  const details: Record<string, string> = {};

  const name = typeof r.name === "string" ? r.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    details.name = "Name must be between 2 and 80 characters.";
  }

  const email = typeof r.email === "string" ? r.email.trim().toLowerCase() : "";
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    details.email = "Provide a valid contact email address.";
  }

  const channelRaw = typeof r.channel === "string" ? r.channel.trim() : "general";
  if (!ALLOWED_CHANNELS.has(channelRaw)) {
    details.channel = "Select a valid routing channel.";
  }

  const message = typeof r.message === "string" ? r.message.trim() : "";
  if (message.length < 10 || message.length > 1500) {
    details.message = "Message must be between 10 and 1500 characters.";
  }

  if (Object.keys(details).length > 0) {
    return {
      ok: false,
      message: "Validation failed for one or more fields.",
      details,
    };
  }

  return {
    ok: true,
    value: {
      name,
      email,
      channel: channelRaw as ValidatedDispatchInput["channel"],
      message,
    },
  };
}

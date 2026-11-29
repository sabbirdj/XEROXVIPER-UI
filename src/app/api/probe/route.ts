import {
  buildErrorResponse,
  buildJsonResponse,
  checkRateLimit,
  extractVercelContext,
  rateLimitHeaders,
  sha256Hex,
  validateProbeInput,
} from "../../../lib/edge-utils.ts";

export const runtime = "edge";

const MAX_BODY_BYTES = 16 * 1024; // 16 KB bounded payload

export async function POST(request: Request) {
  const startedAt = performance.now();
  const ctx = await extractVercelContext(request.headers);

  const rl = checkRateLimit(`probe:${ctx.clientHash}`, 30, 60_000);
  const rlHeaders = rateLimitHeaders(rl);

  if (!rl.allowed) {
    return buildErrorResponse(
      "RATE_LIMITED",
      "Probe rate limit exceeded. Wait before issuing additional burst checks.",
      429,
      {
        startedAt,
        requestId: ctx.requestId,
        region: ctx.region,
        extraHeaders: {
          ...rlHeaders,
          "Retry-After": String(Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000))),
        },
      }
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return buildErrorResponse(
      "PAYLOAD_TOO_LARGE",
      "Probe payload exceeds the 16 KB Edge boundary limit.",
      413,
      { startedAt, requestId: ctx.requestId, region: ctx.region, extraHeaders: rlHeaders }
    );
  }

  let rawBodyText = "";
  let parsed: unknown;
  const parseStart = performance.now();

  try {
    rawBodyText = await request.text();
    if (new TextEncoder().encode(rawBodyText).length > MAX_BODY_BYTES) {
      return buildErrorResponse(
        "PAYLOAD_TOO_LARGE",
        "Probe payload exceeds the 16 KB Edge boundary limit.",
        413,
        { startedAt, requestId: ctx.requestId, region: ctx.region, extraHeaders: rlHeaders }
      );
    }
    parsed = rawBodyText.length > 0 ? JSON.parse(rawBodyText) : {};
  } catch {
    return buildErrorResponse(
      "MALFORMED_JSON",
      "Request body could not be parsed as valid JSON.",
      400,
      { startedAt, requestId: ctx.requestId, region: ctx.region, extraHeaders: rlHeaders }
    );
  }

  const parseMs = Number((performance.now() - parseStart).toFixed(2));
  const validation = validateProbeInput(parsed);

  if (!validation.ok) {
    return buildErrorResponse("VALIDATION_ERROR", validation.message, 400, {
      startedAt,
      requestId: ctx.requestId,
      region: ctx.region,
      details: validation.details,
      extraHeaders: rlHeaders,
    });
  }

  const { target, computeDigest, simulateWorkMs, payload } = validation.value;

  if (simulateWorkMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, simulateWorkMs));
  }

  const hashStart = performance.now();
  const canonicalPayload = JSON.stringify(payload);
  const sha256 = computeDigest ? await sha256Hex(canonicalPayload) : null;
  const hashMs = Number((performance.now() - hashStart).toFixed(2));

  return buildJsonResponse(
    {
      ok: true,
      probe: {
        target,
        requestId: ctx.requestId,
        region: ctx.region,
        bytesReceived: new TextEncoder().encode(rawBodyText).length,
        canonicalBytes: new TextEncoder().encode(canonicalPayload).length,
        sha256,
        timing: {
          parseMs,
          hashMs,
          simulatedMs: simulateWorkMs,
          totalEdgeMs: Number((performance.now() - startedAt).toFixed(2)),
        },
        echo: payload,
      },
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      cacheControl: "no-store",
      startedAt,
      requestId: ctx.requestId,
      region: ctx.region,
      extraHeaders: rlHeaders,
    }
  );
}

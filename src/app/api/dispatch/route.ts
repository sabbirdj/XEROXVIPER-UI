import {
  buildErrorResponse,
  buildJsonResponse,
  checkRateLimit,
  extractVercelContext,
  rateLimitHeaders,
  sha256Hex,
  validateDispatchInput,
} from "../../../lib/edge-utils.ts";

export const runtime = "edge";

const MAX_DISPATCH_BYTES = 8 * 1024;

export async function POST(request: Request) {
  const startedAt = performance.now();
  const ctx = await extractVercelContext(request.headers);

  const rl = checkRateLimit(`dispatch:${ctx.clientHash}`, 5, 60_000);
  const rlHeaders = rateLimitHeaders(rl);

  if (!rl.allowed) {
    return buildErrorResponse(
      "RATE_LIMITED",
      "Transmission quota reached. Please wait 60 seconds before sending another dispatch.",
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

  let bodyText = "";
  let parsed: unknown;
  try {
    bodyText = await request.text();
    if (new TextEncoder().encode(bodyText).length > MAX_DISPATCH_BYTES) {
      return buildErrorResponse(
        "PAYLOAD_TOO_LARGE",
        "Dispatch payload exceeds 8 KB limit.",
        413,
        { startedAt, requestId: ctx.requestId, region: ctx.region, extraHeaders: rlHeaders }
      );
    }
    parsed = JSON.parse(bodyText);
  } catch {
    return buildErrorResponse(
      "MALFORMED_JSON",
      "Dispatch request must be valid JSON.",
      400,
      { startedAt, requestId: ctx.requestId, region: ctx.region, extraHeaders: rlHeaders }
    );
  }

  const validation = validateDispatchInput(parsed);
  if (!validation.ok) {
    return buildErrorResponse("VALIDATION_ERROR", validation.message, 400, {
      startedAt,
      requestId: ctx.requestId,
      region: ctx.region,
      details: validation.details,
      extraHeaders: rlHeaders,
    });
  }

  const receiptSeed = `${ctx.requestId}:${validation.value.email}:${validation.value.channel}:${Date.now()}`;
  const receiptHash = (await sha256Hex(receiptSeed)).slice(0, 24).toUpperCase();

  return buildJsonResponse(
    {
      ok: true,
      receipt: {
        id: `XV-${receiptHash.slice(0, 8)}`,
        verificationHash: receiptHash,
        channel: validation.value.channel,
        region: ctx.region,
        acceptedAt: new Date().toISOString(),
        status: validation.isHoneypot ? "FILTERED" : "QUEUED_EDGE",
      },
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

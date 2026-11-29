import {
  buildErrorResponse,
  buildJsonResponse,
  extractVercelContext,
} from "../../../lib/edge-utils.ts";
import {
  generateTelemetrySnapshot,
  type TelemetryMode,
} from "../../../lib/showcase-registry.ts";

export const runtime = "edge";

const VALID_MODES = new Set<TelemetryMode>(["nominal", "burst", "failover"]);

export async function GET(request: Request) {
  const startedAt = performance.now();
  const ctx = await extractVercelContext(request.headers);

  const url = new URL(request.url);
  const rawMode = (url.searchParams.get("mode") ?? "nominal").toLowerCase();

  if (!VALID_MODES.has(rawMode as TelemetryMode)) {
    return buildErrorResponse(
      "INVALID_TELEMETRY_MODE",
      "Query parameter 'mode' must be one of: nominal, burst, failover.",
      400,
      {
        startedAt,
        requestId: ctx.requestId,
        region: ctx.region,
        details: { mode: rawMode },
      }
    );
  }

  const snapshot = generateTelemetrySnapshot(rawMode as TelemetryMode);

  return buildJsonResponse(
    {
      ...snapshot,
      edge: {
        region: ctx.region,
        requestId: ctx.requestId,
      },
    },
    {
      status: 200,
      cacheControl: "public, s-maxage=10, stale-while-revalidate=30",
      startedAt,
      requestId: ctx.requestId,
      region: ctx.region,
    }
  );
}

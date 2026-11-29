import { buildJsonResponse, extractVercelContext } from "../../../lib/edge-utils.ts";

export const runtime = "edge";

export async function GET(request: Request) {
  const startedAt = performance.now();
  const ctx = await extractVercelContext(request.headers);

  return buildJsonResponse(
    {
      ok: true,
      service: "xeroxviper.tech",
      status: "NOMINAL",
      runtime: ctx.runtime,
      edge: {
        region: ctx.region,
        country: ctx.country,
        city: ctx.city,
        requestId: ctx.requestId,
      },
      checks: {
        webCrypto: typeof crypto?.subtle?.digest === "function",
        edgeIsolate: true,
        cacheShield: "SWR_ENABLED",
      },
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      cacheControl: "no-store, max-age=0",
      startedAt,
      requestId: ctx.requestId,
      region: ctx.region,
    }
  );
}

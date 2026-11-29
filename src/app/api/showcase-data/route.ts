import {
  buildJsonResponse,
  extractVercelContext,
  sha256Hex,
} from "../../../lib/edge-utils.ts";
import { ARCHITECTURE_LAYERS, BASE_EDGE_NODES } from "../../../lib/showcase-registry.ts";

export const runtime = "edge";

const REGISTRY_PAYLOAD = {
  ok: true,
  domain: "xeroxviper.tech",
  specVersion: "2026.11-edge",
  architectureLayers: ARCHITECTURE_LAYERS,
  edgePops: BASE_EDGE_NODES,
  optimizationProfile: {
    renderStrategy: "SSG Shell + Client Interactive Modules",
    apiRuntime: "Vercel Edge V8 Isolates",
    cacheStrategy: "public, s-maxage=60, stale-while-revalidate=300",
    conditionalGet: "SHA-256 ETag 304 Not Modified",
    securityHeaders: ["HSTS", "X-Frame-Options: DENY", "nosniff", "Permissions-Policy"],
  },
};

export async function GET(request: Request) {
  const startedAt = performance.now();
  const ctx = await extractVercelContext(request.headers);

  const canonical = JSON.stringify(REGISTRY_PAYLOAD);
  const etag = `"xv-${(await sha256Hex(canonical)).slice(0, 16)}"`;
  const ifNoneMatch = request.headers.get("if-none-match");

  if (ifNoneMatch && ifNoneMatch === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "X-Request-Id": ctx.requestId,
        "X-Edge-Region": ctx.region,
      },
    });
  }

  return buildJsonResponse(REGISTRY_PAYLOAD, {
    status: 200,
    cacheControl: "public, s-maxage=60, stale-while-revalidate=300",
    startedAt,
    requestId: ctx.requestId,
    region: ctx.region,
    extraHeaders: {
      ETag: etag,
    },
  });
}

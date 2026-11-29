import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  checkRateLimit,
  extractRegionFromVercelId,
  sha256Hex,
  validateDispatchInput,
  validateProbeInput,
} from "../edge-utils.ts";
import { GET as healthGet } from "../../app/api/health/route.ts";
import { GET as telemetryGet } from "../../app/api/telemetry/route.ts";
import { POST as probePost } from "../../app/api/probe/route.ts";
import { GET as showcaseGet } from "../../app/api/showcase-data/route.ts";
import { POST as dispatchPost } from "../../app/api/dispatch/route.ts";

describe("edge-utils", () => {
  it("computes deterministic SHA-256 hex digest", async () => {
    const hash = await sha256Hex("xeroxviper.tech");
    assert.equal(hash.length, 64);
    assert.equal(hash, await sha256Hex("xeroxviper.tech"));
  });

  it("extracts region from x-vercel-id header", () => {
    assert.equal(extractRegionFromVercelId("iad1::abc123"), "iad1");
    assert.equal(extractRegionFromVercelId("fra1:iad1::xyz"), "fra1");
    assert.equal(extractRegionFromVercelId(null), "local-dev");
  });

  it("enforces sliding window rate limits", () => {
    const key = `test-${Date.now()}`;
    const r1 = checkRateLimit(key, 2, 10_000, 1000);
    const r2 = checkRateLimit(key, 2, 10_000, 1001);
    const r3 = checkRateLimit(key, 2, 10_000, 1002);
    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.equal(r3.remaining, 0);
  });

  it("validates probe and dispatch inputs strictly", () => {
    const badProbe = validateProbeInput({ target: "bad target!" });
    assert.equal(badProbe.ok, false);

    const goodProbe = validateProbeInput({ target: "edge-node-01", simulateWorkMs: 250 });
    assert.equal(goodProbe.ok, true);
    if (goodProbe.ok) {
      assert.equal(goodProbe.value.simulateWorkMs, 50); // clamped
    }

    const badDispatch = validateDispatchInput({ name: "A", email: "bad", message: "short" });
    assert.equal(badDispatch.ok, false);

    const honeypot = validateDispatchInput({
      name: "Bot",
      email: "bot@example.com",
      message: "spam message here",
      website: "https://spam.invalid",
    });
    assert.equal(honeypot.ok, true);
    if (honeypot.ok) {
      assert.equal(honeypot.isHoneypot, true);
    }
  });
});

describe("Vercel Edge API route handlers", () => {
  it("GET /api/health returns NOMINAL edge payload with timing header", async () => {
    const req = new Request("https://xeroxviper.tech/api/health", {
      headers: { "x-vercel-id": "sin1::test-001", "x-vercel-ip-country": "SG" },
    });
    const res = await healthGet(req);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("X-Edge-Region"), "sin1");
    assert.ok(res.headers.get("X-Response-Time"));
    const body = (await res.json()) as { ok: boolean; status: string; edge: { region: string } };
    assert.equal(body.ok, true);
    assert.equal(body.status, "NOMINAL");
    assert.equal(body.edge.region, "sin1");
  });

  it("GET /api/telemetry rejects invalid mode and serves valid mode with SWR cache headers", async () => {
    const badRes = await telemetryGet(new Request("https://xeroxviper.tech/api/telemetry?mode=invalid"));
    assert.equal(badRes.status, 400);

    const okRes = await telemetryGet(new Request("https://xeroxviper.tech/api/telemetry?mode=burst"));
    assert.equal(okRes.status, 200);
    assert.match(okRes.headers.get("Cache-Control") ?? "", /s-maxage=10/);
    const data = (await okRes.json()) as { mode: string; nodes: unknown[] };
    assert.equal(data.mode, "burst");
    assert.equal(data.nodes.length, 8);
  });

  it("GET /api/showcase-data supports conditional 304 ETag negotiation", async () => {
    const res1 = await showcaseGet(new Request("https://xeroxviper.tech/api/showcase-data"));
    assert.equal(res1.status, 200);
    const etag = res1.headers.get("ETag");
    assert.ok(etag);

    const res2 = await showcaseGet(
      new Request("https://xeroxviper.tech/api/showcase-data", {
        headers: { "if-none-match": etag! },
      })
    );
    assert.equal(res2.status, 304);
  });

  it("POST /api/probe hashes payload and rejects malformed JSON", async () => {
    const badRes = await probePost(
      new Request("https://xeroxviper.tech/api/probe", {
        method: "POST",
        body: "{bad json",
      })
    );
    assert.equal(badRes.status, 400);

    const okRes = await probePost(
      new Request("https://xeroxviper.tech/api/probe", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.42" },
        body: JSON.stringify({ target: "edge-echo", payload: { frame: 42 } }),
      })
    );
    assert.equal(okRes.status, 200);
    const data = (await okRes.json()) as { ok: boolean; probe: { sha256: string } };
    assert.equal(data.ok, true);
    assert.equal(data.probe.sha256.length, 64);
  });

  it("POST /api/dispatch validates and issues verification receipt", async () => {
    const res = await dispatchPost(
      new Request("https://xeroxviper.tech/api/dispatch", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.99" },
        body: JSON.stringify({
          name: "Viper Operator",
          email: "ops@xeroxviper.tech",
          channel: "edge-ops",
          message: "Testing end-to-end Vercel Edge dispatch pipeline.",
        }),
      })
    );
    assert.equal(res.status, 200);
    const data = (await res.json()) as { ok: boolean; receipt: { id: string; status: string } };
    assert.equal(data.ok, true);
    assert.match(data.receipt.id, /^XV-/);
    assert.equal(data.receipt.status, "QUEUED_EDGE");
  });
});

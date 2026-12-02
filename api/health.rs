use serde_json::json;
use std::time::Instant;
use vercel_runtime::{run, Body, Error, Request, Response, StatusCode};
use xeroxviper_core::now_epoch_secs;
use xeroxviper_core::vercel_adapter::{context_from_request, json_response};

async fn handler(req: Request) -> Result<Response<Body>, Error> {
    let started = Instant::now();
    let ctx = context_from_request(&req);

    let payload = json!({
        "ok": true,
        "service": "xeroxviper.tech",
        "status": "NOMINAL",
        "runtime": "rust",
        "edge": {
            "region": ctx.region,
            "country": ctx.country,
            "city": ctx.city,
            "requestId": ctx.request_id,
        },
        "checks": {
            "sha2Crate": true,
            "rustBinary": true,
            "cacheShield": "SWR_ENABLED",
        },
        "timestamp": now_epoch_secs(),
    });

    json_response(
        StatusCode::OK,
        &payload,
        "no-store, max-age=0",
        &ctx,
        started,
        &[],
    )
}

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(handler).await
}

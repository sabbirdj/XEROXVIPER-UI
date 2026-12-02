use serde_json::json;
use std::time::Instant;
use vercel_runtime::{run, Body, Error, Request, Response, StatusCode};
use xeroxviper_core::vercel_adapter::{context_from_request, error_response, json_response};
use xeroxviper_core::{generate_telemetry_snapshot, now_epoch_secs};

async fn handler(req: Request) -> Result<Response<Body>, Error> {
    let started = Instant::now();
    let ctx = context_from_request(&req);

    let mode = req
        .uri()
        .query()
        .and_then(|q| {
            q.split('&')
                .filter_map(|pair| pair.split_once('='))
                .find(|(k, _)| *k == "mode")
                .map(|(_, v)| v.to_ascii_lowercase())
        })
        .unwrap_or_else(|| "nominal".to_string());

    if !matches!(mode.as_str(), "nominal" | "burst" | "failover") {
        return error_response(
            StatusCode::BAD_REQUEST,
            "INVALID_TELEMETRY_MODE",
            "Query parameter 'mode' must be one of: nominal, burst, failover.",
            Some(json!({ "mode": mode })),
            &ctx,
            started,
            &[],
        );
    }

    let snapshot = generate_telemetry_snapshot(&mode, now_epoch_secs());
    let mut payload = serde_json::to_value(snapshot).unwrap_or_else(|_| json!({ "ok": true }));
    payload["edge"] = json!({
        "region": ctx.region,
        "requestId": ctx.request_id,
    });

    json_response(
        StatusCode::OK,
        &payload,
        "public, s-maxage=10, stale-while-revalidate=30",
        &ctx,
        started,
        &[],
    )
}

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(handler).await
}

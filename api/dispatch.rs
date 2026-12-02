use serde_json::json;
use std::time::Instant;
use vercel_runtime::{run, Body, Error, Request, Response, StatusCode};
use xeroxviper_core::vercel_adapter::{
    body_bytes, context_from_request, error_response, json_response,
};
use xeroxviper_core::{
    check_rate_limit, now_epoch_ms, sha256_hex, validate_dispatch_input, RawDispatchInput,
};

const MAX_DISPATCH_BYTES: usize = 8 * 1024;

async fn handler(req: Request) -> Result<Response<Body>, Error> {
    let started = Instant::now();
    let ctx = context_from_request(&req);

    let rl = check_rate_limit(&format!("dispatch:{}", ctx.client_hash), 5, 60_000);
    let limit_s = rl.limit.to_string();
    let rem_s = rl.remaining.to_string();
    let reset_s = rl.reset_at_sec.to_string();
    let rl_headers = [
        ("X-RateLimit-Limit", limit_s.as_str()),
        ("X-RateLimit-Remaining", rem_s.as_str()),
        ("X-RateLimit-Reset", reset_s.as_str()),
    ];

    if !rl.allowed {
        return error_response(
            StatusCode::TOO_MANY_REQUESTS,
            "RATE_LIMITED",
            "Transmission quota reached. Please wait 60 seconds before sending another dispatch.",
            None,
            &ctx,
            started,
            &rl_headers,
        );
    }

    let raw_bytes = body_bytes(&req);
    if raw_bytes.len() > MAX_DISPATCH_BYTES {
        return error_response(
            StatusCode::PAYLOAD_TOO_LARGE,
            "PAYLOAD_TOO_LARGE",
            "Dispatch payload exceeds 8 KB limit.",
            None,
            &ctx,
            started,
            &rl_headers,
        );
    }

    let parsed: RawDispatchInput = match serde_json::from_slice(raw_bytes) {
        Ok(v) => v,
        Err(_) => {
            return error_response(
                StatusCode::BAD_REQUEST,
                "MALFORMED_JSON",
                "Dispatch request must be valid JSON.",
                None,
                &ctx,
                started,
                &rl_headers,
            );
        }
    };

    let validated = match validate_dispatch_input(parsed) {
        Ok(v) => v,
        Err((msg, details)) => {
            return error_response(
                StatusCode::BAD_REQUEST,
                "VALIDATION_ERROR",
                &msg,
                Some(json!(details)),
                &ctx,
                started,
                &rl_headers,
            );
        }
    };

    let seed = format!(
        "{}:{}:{}:{}",
        ctx.request_id,
        validated.email,
        validated.channel,
        now_epoch_ms()
    );
    let receipt_hash = sha256_hex(&seed)[..24].to_ascii_uppercase();

    let payload = json!({
        "ok": true,
        "receipt": {
            "id": format!("XV-{}", &receipt_hash[..8]),
            "verificationHash": receipt_hash,
            "channel": validated.channel,
            "region": ctx.region,
            "runtime": "rust",
            "acceptedAt": now_epoch_ms(),
            "status": if validated.is_honeypot { "FILTERED" } else { "QUEUED_RUST" },
        }
    });

    json_response(StatusCode::OK, &payload, "no-store", &ctx, started, &rl_headers)
}

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(handler).await
}

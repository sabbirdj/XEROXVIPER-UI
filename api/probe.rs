use serde_json::json;
use std::time::{Duration, Instant};
use vercel_runtime::{run, Body, Error, Request, Response, StatusCode};
use xeroxviper_core::vercel_adapter::{
    body_bytes, context_from_request, error_response, header_str, json_response,
};
use xeroxviper_core::{
    check_rate_limit, elapsed_ms, now_epoch_ms, sha256_hex, validate_probe_input, RawProbeInput,
};

const MAX_BODY_BYTES: usize = 16 * 1024;

async fn handler(req: Request) -> Result<Response<Body>, Error> {
    let started = Instant::now();
    let ctx = context_from_request(&req);

    let rl = check_rate_limit(&format!("probe:{}", ctx.client_hash), 30, 60_000);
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
            "Probe rate limit exceeded. Wait before issuing additional burst checks.",
            None,
            &ctx,
            started,
            &rl_headers,
        );
    }

    if let Some(len_str) = header_str(&req, "content-length") {
        if let Ok(len) = len_str.parse::<usize>() {
            if len > MAX_BODY_BYTES {
                return error_response(
                    StatusCode::PAYLOAD_TOO_LARGE,
                    "PAYLOAD_TOO_LARGE",
                    "Probe payload exceeds the 16 KB Rust serverless limit.",
                    None,
                    &ctx,
                    started,
                    &rl_headers,
                );
            }
        }
    }

    let raw_bytes = body_bytes(&req);
    if raw_bytes.len() > MAX_BODY_BYTES {
        return error_response(
            StatusCode::PAYLOAD_TOO_LARGE,
            "PAYLOAD_TOO_LARGE",
            "Probe payload exceeds the 16 KB Rust serverless limit.",
            None,
            &ctx,
            started,
            &rl_headers,
        );
    }

    let parse_start = Instant::now();
    let parsed: RawProbeInput = if raw_bytes.is_empty() {
        RawProbeInput {
            target: None,
            compute_digest: None,
            simulate_work_ms: None,
            payload: None,
        }
    } else {
        match serde_json::from_slice(raw_bytes) {
            Ok(v) => v,
            Err(_) => {
                return error_response(
                    StatusCode::BAD_REQUEST,
                    "MALFORMED_JSON",
                    "Request body could not be parsed as valid JSON.",
                    None,
                    &ctx,
                    started,
                    &rl_headers,
                );
            }
        }
    };
    let parse_ms = elapsed_ms(parse_start);

    let validated = match validate_probe_input(parsed) {
        Ok(v) => v,
        Err((msg, details)) => {
            return error_response(
                StatusCode::BAD_REQUEST,
                "VALIDATION_ERROR",
                &msg,
                Some(details),
                &ctx,
                started,
                &rl_headers,
            );
        }
    };

    if validated.simulate_work_ms > 0 {
        tokio::time::sleep(Duration::from_millis(validated.simulate_work_ms)).await;
    }

    let hash_start = Instant::now();
    let canonical = validated.payload.to_string();
    let sha256 = if validated.compute_digest {
        Some(sha256_hex(&canonical))
    } else {
        None
    };
    let hash_ms = elapsed_ms(hash_start);

    let payload = json!({
        "ok": true,
        "probe": {
            "target": validated.target,
            "requestId": ctx.request_id,
            "region": ctx.region,
            "runtime": "rust",
            "bytesReceived": raw_bytes.len(),
            "canonicalBytes": canonical.len(),
            "sha256": sha256,
            "timing": {
                "parseMs": parse_ms,
                "hashMs": hash_ms,
                "simulatedMs": validated.simulate_work_ms,
                "totalEdgeMs": elapsed_ms(started),
            },
            "echo": validated.payload,
        },
        "timestamp": now_epoch_ms(),
    });

    json_response(StatusCode::OK, &payload, "no-store", &ctx, started, &rl_headers)
}

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(handler).await
}

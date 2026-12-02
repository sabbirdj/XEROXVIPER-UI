use serde_json::{json, Value};
use std::collections::HashMap;
use std::time::{Duration, Instant};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use xeroxviper_core::{
    build_edge_context, check_rate_limit, elapsed_ms, generate_telemetry_snapshot, now_epoch_ms,
    now_epoch_secs, sha256_hex, showcase_registry_payload, validate_dispatch_input,
    validate_probe_input, RawDispatchInput, RawProbeInput,
};

fn build_http_response(
    status: u16,
    reason: &str,
    body: &str,
    cache_control: &str,
    request_id: &str,
    duration_ms: f64,
    extra_headers: &[(&str, &str)],
) -> Vec<u8> {
    let mut headers = format!(
        "HTTP/1.1 {status} {reason}\r\n\
         Content-Type: application/json; charset=utf-8\r\n\
         Content-Length: {}\r\n\
         Cache-Control: {cache_control}\r\n\
         X-Request-Id: {request_id}\r\n\
         X-Edge-Region: local-rust\r\n\
         X-Response-Time: {duration_ms}ms\r\n\
         X-Backend-Runtime: rust-local\r\n\
         Connection: close\r\n",
        body.len()
    );
    for (k, v) in extra_headers {
        headers.push_str(&format!("{k}: {v}\r\n"));
    }
    headers.push_str("\r\n");
    let mut out = headers.into_bytes();
    out.extend_from_slice(body.as_bytes());
    out
}

async fn handle_client(mut stream: TcpStream) {
    let mut buf = Vec::with_capacity(4096);
    let mut chunk = [0u8; 4096];
    let mut header_end = None;
    let mut content_length = 0usize;

    loop {
        let n = match stream.read(&mut chunk).await {
            Ok(0) => break,
            Ok(n) => n,
            Err(_) => return,
        };
        buf.extend_from_slice(&chunk[..n]);

        if header_end.is_none() {
            if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
                header_end = Some(pos + 4);
                let head_str = String::from_utf8_lossy(&buf[..pos]);
                for line in head_str.lines() {
                    if let Some((k, v)) = line.split_once(':') {
                        if k.trim().eq_ignore_ascii_case("content-length") {
                            content_length = v.trim().parse::<usize>().unwrap_or(0);
                        }
                    }
                }
            }
        }

        if let Some(end) = header_end {
            if buf.len() >= end + content_length || buf.len() >= 64 * 1024 {
                break;
            }
        }
    }

    if buf.is_empty() {
        return;
    }

    let started = Instant::now();
    let raw = String::from_utf8_lossy(&buf);
    let (head, body) = raw.split_once("\r\n\r\n").unwrap_or((&raw, ""));
    let mut lines = head.lines();
    let request_line = lines.next().unwrap_or("");
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("GET");
    let target = parts.next().unwrap_or("/");
    let (path, query) = target.split_once('?').unwrap_or((target, ""));

    let mut req_headers = HashMap::new();
    for line in lines {
        if let Some((k, v)) = line.split_once(':') {
            req_headers.insert(k.trim().to_ascii_lowercase(), v.trim().to_string());
        }
    }

    let ctx = build_edge_context(
        req_headers.get("x-vercel-id").map(String::as_str),
        req_headers.get("x-vercel-ip-country").map(String::as_str),
        req_headers.get("x-vercel-ip-city").map(String::as_str),
        req_headers.get("x-forwarded-for").map(String::as_str),
    );

    let resp_bytes = match (method, path) {
        ("GET", "/api/health") => {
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
                "checks": { "sha2Crate": true, "rustBinary": true, "cacheShield": "SWR_ENABLED" },
                "timestamp": now_epoch_secs(),
            });
            build_http_response(
                200,
                "OK",
                &payload.to_string(),
                "no-store, max-age=0",
                &ctx.request_id,
                elapsed_ms(started),
                &[],
            )
        }
        ("GET", "/api/telemetry") => {
            let mode = query
                .split('&')
                .filter_map(|p| p.split_once('='))
                .find(|(k, _)| *k == "mode")
                .map(|(_, v)| v.to_ascii_lowercase())
                .unwrap_or_else(|| "nominal".to_string());
            if !matches!(mode.as_str(), "nominal" | "burst" | "failover") {
                let err = json!({ "ok": false, "error": { "code": "INVALID_TELEMETRY_MODE", "message": "Invalid mode" } });
                build_http_response(
                    400,
                    "Bad Request",
                    &err.to_string(),
                    "no-store",
                    &ctx.request_id,
                    elapsed_ms(started),
                    &[],
                )
            } else {
                let snap = generate_telemetry_snapshot(&mode, now_epoch_secs());
                let mut val = serde_json::to_value(snap).unwrap_or_else(|_| json!({"ok": true}));
                val["edge"] = json!({ "region": ctx.region, "requestId": ctx.request_id });
                build_http_response(
                    200,
                    "OK",
                    &val.to_string(),
                    "public, s-maxage=10, stale-while-revalidate=30",
                    &ctx.request_id,
                    elapsed_ms(started),
                    &[],
                )
            }
        }
        ("GET", "/api/showcase-data") => {
            let payload = showcase_registry_payload();
            let etag = format!("\"xv-rs-{}\"", &sha256_hex(&payload.to_string())[..16]);
            if req_headers.get("if-none-match").map(String::as_str) == Some(etag.as_str()) {
                build_http_response(
                    304,
                    "Not Modified",
                    "",
                    "public, s-maxage=60, stale-while-revalidate=300",
                    &ctx.request_id,
                    elapsed_ms(started),
                    &[("ETag", etag.as_str())],
                )
            } else {
                build_http_response(
                    200,
                    "OK",
                    &payload.to_string(),
                    "public, s-maxage=60, stale-while-revalidate=300",
                    &ctx.request_id,
                    elapsed_ms(started),
                    &[("ETag", etag.as_str())],
                )
            }
        }
        ("POST", "/api/probe") => {
            let rl = check_rate_limit(&format!("probe:{}", ctx.client_hash), 30, 60_000);
            if !rl.allowed {
                let err = json!({ "ok": false, "error": { "code": "RATE_LIMITED", "message": "Rate limit exceeded" } });
                build_http_response(
                    429,
                    "Too Many Requests",
                    &err.to_string(),
                    "no-store",
                    &ctx.request_id,
                    elapsed_ms(started),
                    &[],
                )
            } else {
                let parsed: Result<RawProbeInput, _> = if body.trim().is_empty() {
                    Ok(RawProbeInput {
                        target: None,
                        compute_digest: None,
                        simulate_work_ms: None,
                        payload: None,
                    })
                } else {
                    serde_json::from_str(body)
                };
                match parsed.map(validate_probe_input) {
                    Ok(Ok(v)) => {
                        if v.simulate_work_ms > 0 {
                            tokio::time::sleep(Duration::from_millis(v.simulate_work_ms)).await;
                        }
                        let hash_start = Instant::now();
                        let canonical = v.payload.to_string();
                        let sha256 = v.compute_digest.then(|| sha256_hex(&canonical));
                        let hash_ms = elapsed_ms(hash_start);
                        let res_val = json!({
                            "ok": true,
                            "probe": {
                                "target": v.target,
                                "requestId": ctx.request_id,
                                "region": ctx.region,
                                "runtime": "rust",
                                "bytesReceived": body.len(),
                                "canonicalBytes": canonical.len(),
                                "sha256": sha256,
                                "timing": { "hashMs": hash_ms, "totalEdgeMs": elapsed_ms(started) },
                                "echo": v.payload,
                            },
                            "timestamp": now_epoch_ms(),
                        });
                        build_http_response(
                            200,
                            "OK",
                            &res_val.to_string(),
                            "no-store",
                            &ctx.request_id,
                            elapsed_ms(started),
                            &[],
                        )
                    }
                    Ok(Err((msg, details))) => {
                        let err = json!({ "ok": false, "error": { "code": "VALIDATION_ERROR", "message": msg, "details": details } });
                        build_http_response(
                            400,
                            "Bad Request",
                            &err.to_string(),
                            "no-store",
                            &ctx.request_id,
                            elapsed_ms(started),
                            &[],
                        )
                    }
                    Err(_) => {
                        let err = json!({ "ok": false, "error": { "code": "MALFORMED_JSON", "message": "Invalid JSON" } });
                        build_http_response(
                            400,
                            "Bad Request",
                            &err.to_string(),
                            "no-store",
                            &ctx.request_id,
                            elapsed_ms(started),
                            &[],
                        )
                    }
                }
            }
        }
        ("POST", "/api/dispatch") => {
            let parsed: Result<RawDispatchInput, _> = serde_json::from_str(body);
            match parsed.map(validate_dispatch_input) {
                Ok(Ok(v)) => {
                    let seed = format!(
                        "{}:{}:{}:{}",
                        ctx.request_id,
                        v.email,
                        v.channel,
                        now_epoch_ms()
                    );
                    let hash = sha256_hex(&seed)[..24].to_ascii_uppercase();
                    let res_val = json!({
                        "ok": true,
                        "receipt": {
                            "id": format!("XV-{}", &hash[..8]),
                            "verificationHash": hash,
                            "channel": v.channel,
                            "region": ctx.region,
                            "runtime": "rust",
                            "acceptedAt": now_epoch_ms(),
                            "status": if v.is_honeypot { "FILTERED" } else { "QUEUED_RUST" },
                        }
                    });
                    build_http_response(
                        200,
                        "OK",
                        &res_val.to_string(),
                        "no-store",
                        &ctx.request_id,
                        elapsed_ms(started),
                        &[],
                    )
                }
                Ok(Err((msg, details))) => {
                    let err = json!({ "ok": false, "error": { "code": "VALIDATION_ERROR", "message": msg, "details": Value::Object(details.into_iter().map(|(k,v)| (k.to_string(), json!(v))).collect()) } });
                    build_http_response(
                        400,
                        "Bad Request",
                        &err.to_string(),
                        "no-store",
                        &ctx.request_id,
                        elapsed_ms(started),
                        &[],
                    )
                }
                Err(_) => {
                    let err = json!({ "ok": false, "error": { "code": "MALFORMED_JSON", "message": "Invalid JSON" } });
                    build_http_response(
                        400,
                        "Bad Request",
                        &err.to_string(),
                        "no-store",
                        &ctx.request_id,
                        elapsed_ms(started),
                        &[],
                    )
                }
            }
        }
        _ => {
            let err = json!({ "ok": false, "error": { "code": "NOT_FOUND", "message": "Route not found" } });
            build_http_response(
                404,
                "Not Found",
                &err.to_string(),
                "no-store",
                &ctx.request_id,
                elapsed_ms(started),
                &[],
            )
        }
    };

    let _ = stream.write_all(&resp_bytes).await;
}

#[tokio::main]
async fn main() {
    let addr = "127.0.0.1:3001";
    let listener = TcpListener::bind(addr).await.expect("bind 127.0.0.1:3001");
    println!("xeroxviper.tech Rust local backend listening on http://{addr}");
    loop {
        if let Ok((stream, _)) = listener.accept().await {
            tokio::spawn(handle_client(stream));
        }
    }
}

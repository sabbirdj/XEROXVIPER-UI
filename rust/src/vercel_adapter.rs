use crate::{build_edge_context, elapsed_ms, EdgeContext};
use serde_json::{json, Value};
use std::time::Instant;
use vercel_runtime::{Body, Error, Request, Response, StatusCode};

pub fn header_str<'a>(req: &'a Request, name: &str) -> Option<&'a str> {
    req.headers().get(name).and_then(|v| v.to_str().ok())
}

pub fn context_from_request(req: &Request) -> EdgeContext {
    build_edge_context(
        header_str(req, "x-vercel-id"),
        header_str(req, "x-vercel-ip-country"),
        header_str(req, "x-vercel-ip-city"),
        header_str(req, "x-forwarded-for"),
    )
}

pub fn body_bytes(req: &Request) -> &[u8] {
    match req.body() {
        Body::Empty => &[],
        Body::Text(s) => s.as_bytes(),
        Body::Binary(b) => b.as_slice(),
    }
}

pub fn json_response(
    status: StatusCode,
    payload: &Value,
    cache_control: &str,
    ctx: &EdgeContext,
    started: Instant,
    extra_headers: &[(&str, &str)],
) -> Result<Response<Body>, Error> {
    let duration_ms = elapsed_ms(started);
    let mut builder = Response::builder()
        .status(status)
        .header("Content-Type", "application/json; charset=utf-8")
        .header("Cache-Control", cache_control)
        .header("X-Request-Id", &ctx.request_id)
        .header("X-Edge-Region", &ctx.region)
        .header("X-Response-Time", format!("{duration_ms}ms"))
        .header("X-Backend-Runtime", "rust-vercel")
        .header("X-Content-Type-Options", "nosniff");

    for (k, v) in extra_headers {
        builder = builder.header(*k, *v);
    }

    Ok(builder.body(Body::Text(payload.to_string()))?)
}

pub fn error_response(
    status: StatusCode,
    code: &str,
    message: &str,
    details: Option<Value>,
    ctx: &EdgeContext,
    started: Instant,
    extra_headers: &[(&str, &str)],
) -> Result<Response<Body>, Error> {
    let mut err_obj = json!({
        "code": code,
        "message": message,
    });
    if let Some(d) = details {
        err_obj["details"] = d;
    }

    let payload = json!({
        "ok": false,
        "error": err_obj,
        "meta": {
            "requestId": ctx.request_id,
            "region": ctx.region,
        }
    });

    json_response(status, &payload, "no-store", ctx, started, extra_headers)
}

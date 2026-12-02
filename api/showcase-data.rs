use std::time::Instant;
use vercel_runtime::{run, Body, Error, Request, Response, StatusCode};
use xeroxviper_core::vercel_adapter::{context_from_request, header_str, json_response};
use xeroxviper_core::{sha256_hex, showcase_registry_payload};

async fn handler(req: Request) -> Result<Response<Body>, Error> {
    let started = Instant::now();
    let ctx = context_from_request(&req);

    let payload = showcase_registry_payload();
    let etag = format!("\"xv-rs-{}\"", &sha256_hex(&payload.to_string())[..16]);

    if let Some(inm) = header_str(&req, "if-none-match") {
        if inm == etag {
            return Ok(Response::builder()
                .status(StatusCode::NOT_MODIFIED)
                .header("ETag", &etag)
                .header(
                    "Cache-Control",
                    "public, s-maxage=60, stale-while-revalidate=300",
                )
                .header("X-Request-Id", &ctx.request_id)
                .header("X-Edge-Region", &ctx.region)
                .header("X-Backend-Runtime", "rust-vercel")
                .body(Body::Empty)?);
        }
    }

    json_response(
        StatusCode::OK,
        &payload,
        "public, s-maxage=60, stale-while-revalidate=300",
        &ctx,
        started,
        &[("ETag", etag.as_str())],
    )
}

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(handler).await
}

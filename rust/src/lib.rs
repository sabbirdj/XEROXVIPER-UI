use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Instant, SystemTime, UNIX_EPOCH};

pub mod vercel_adapter;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EdgeContext {
    pub request_id: String,
    pub region: String,
    pub country: String,
    pub city: String,
    pub runtime: &'static str,
    pub client_hash: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PopCoords {
    pub x: u32,
    pub y: u32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EdgeNodeMetric {
    pub id: &'static str,
    pub code: &'static str,
    pub city: &'static str,
    pub region: &'static str,
    pub latency_ms: u32,
    pub cache_hit_ratio: f64,
    pub rps: u32,
    pub status: &'static str,
    pub load_pct: u32,
    pub coords: PopCoords,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TelemetrySummary {
    pub total_rps: u32,
    pub avg_cache_hit_pct: f64,
    pub p50_ms: u32,
    pub p95_ms: u32,
    pub p99_ms: u32,
    pub active_pops: usize,
    pub total_pops: usize,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TelemetrySnapshot {
    pub ok: bool,
    pub domain: &'static str,
    pub mode: String,
    pub sampled_at: String,
    pub summary: TelemetrySummary,
    pub throughput_series: Vec<u32>,
    pub nodes: Vec<EdgeNodeMetric>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ArchitectureLayer {
    pub id: &'static str,
    pub index: &'static str,
    pub name: &'static str,
    pub runtime: &'static str,
    pub cache_policy: &'static str,
    pub target_ttfb: &'static str,
    pub summary: &'static str,
    pub guarantees: Vec<&'static str>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RawProbeInput {
    pub target: Option<String>,
    pub compute_digest: Option<bool>,
    pub simulate_work_ms: Option<f64>,
    pub payload: Option<Value>,
}

#[derive(Debug, Clone)]
pub struct ValidatedProbeInput {
    pub target: String,
    pub compute_digest: bool,
    pub simulate_work_ms: u64,
    pub payload: Value,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RawDispatchInput {
    pub name: Option<String>,
    pub email: Option<String>,
    pub channel: Option<String>,
    pub message: Option<String>,
    pub website: Option<String>,
}

#[derive(Debug, Clone)]
pub struct ValidatedDispatchInput {
    pub name: String,
    pub email: String,
    pub channel: String,
    pub message: String,
    pub is_honeypot: bool,
}

pub struct RateLimitResult {
    pub allowed: bool,
    pub limit: u32,
    pub remaining: u32,
    pub reset_at_sec: u64,
}

#[derive(Clone, Copy)]
struct Bucket {
    count: u32,
    reset_at_ms: u128,
}

static RATE_LIMITER: std::sync::OnceLock<Mutex<HashMap<String, Bucket>>> =
    std::sync::OnceLock::new();

pub fn sha256_hex(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn now_epoch_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

pub fn now_epoch_ms() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}

pub fn extract_region_from_vercel_id(vercel_id: Option<&str>) -> String {
    match vercel_id {
        Some(id) if !id.is_empty() => {
            if let Some((first, _)) = id.split_once("::") {
                let region = first.split(':').next().unwrap_or("rust-serverless");
                if !region.is_empty() {
                    return region.to_string();
                }
            }
            "rust-serverless".to_string()
        }
        _ => "local-rust".to_string(),
    }
}

pub fn build_edge_context(
    vercel_id: Option<&str>,
    country: Option<&str>,
    city: Option<&str>,
    forwarded_for: Option<&str>,
) -> EdgeContext {
    let ip = forwarded_for
        .and_then(|s| s.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("127.0.0.1");

    let client_hash = sha256_hex(ip)[..12].to_string();
    let request_id = vercel_id
        .map(str::to_string)
        .unwrap_or_else(|| format!("xv-{}", &sha256_hex(&now_epoch_ms().to_string())[..12]));

    EdgeContext {
        request_id,
        region: extract_region_from_vercel_id(vercel_id),
        country: country.unwrap_or("LOCAL").to_string(),
        city: city.unwrap_or("Rust Serverless").to_string(),
        runtime: "rust",
        client_hash,
    }
}

pub fn check_rate_limit(key: &str, limit: u32, window_ms: u128) -> RateLimitResult {
    let map_mutex = RATE_LIMITER.get_or_init(|| Mutex::new(HashMap::new()));
    let now = now_epoch_ms();
    let mut map = map_mutex.lock().unwrap_or_else(|e| e.into_inner());

    if map.len() > 500 {
        map.retain(|_, v| v.reset_at_ms > now);
    }

    let entry = map.entry(key.to_string()).or_insert(Bucket {
        count: 0,
        reset_at_ms: now + window_ms,
    });

    if entry.reset_at_ms <= now {
        entry.count = 1;
        entry.reset_at_ms = now + window_ms;
        return RateLimitResult {
            allowed: true,
            limit,
            remaining: limit.saturating_sub(1),
            reset_at_sec: ((entry.reset_at_ms + 999) / 1000) as u64,
        };
    }

    if entry.count >= limit {
        return RateLimitResult {
            allowed: false,
            limit,
            remaining: 0,
            reset_at_sec: ((entry.reset_at_ms + 999) / 1000) as u64,
        };
    }

    entry.count += 1;
    RateLimitResult {
        allowed: true,
        limit,
        remaining: limit.saturating_sub(entry.count),
        reset_at_sec: ((entry.reset_at_ms + 999) / 1000) as u64,
    }
}

pub fn validate_probe_input(raw: RawProbeInput) -> Result<ValidatedProbeInput, (String, Value)> {
    let target = raw
        .target
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("rust-echo")
        .chars()
        .take(64)
        .collect::<String>();

    if !target
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-' | ':' | '/'))
    {
        return Err((
            "Target identifier contains unsupported characters.".to_string(),
            json!({ "target": "Use alphanumeric, '.', '_', '-', ':', or '/' only" }),
        ));
    }

    let simulate_work_ms = match raw.simulate_work_ms {
        Some(v) if !v.is_finite() => {
            return Err((
                "simulateWorkMs must be a finite number between 0 and 50.".to_string(),
                json!({ "simulateWorkMs": "Expected number 0..50" }),
            ));
        }
        Some(v) => v.round().clamp(0.0, 50.0) as u64,
        None => 0,
    };

    Ok(ValidatedProbeInput {
        target,
        compute_digest: raw.compute_digest.unwrap_or(true),
        simulate_work_ms,
        payload: raw
            .payload
            .unwrap_or_else(|| json!({ "ping": "xeroxviper.tech" })),
    })
}

pub fn validate_dispatch_input(
    raw: RawDispatchInput,
) -> Result<ValidatedDispatchInput, (String, HashMap<&'static str, &'static str>)> {
    if let Some(ref site) = raw.website {
        if !site.trim().is_empty() {
            return Ok(ValidatedDispatchInput {
                name: "filtered".to_string(),
                email: "filtered@xeroxviper.tech".to_string(),
                channel: "general".to_string(),
                message: "filtered".to_string(),
                is_honeypot: true,
            });
        }
    }

    let mut details = HashMap::new();

    let name = raw.name.as_deref().unwrap_or("").trim().to_string();
    if name.len() < 2 || name.len() > 80 {
        details.insert("name", "Name must be between 2 and 80 characters.");
    }

    let email = raw
        .email
        .as_deref()
        .unwrap_or("")
        .trim()
        .to_ascii_lowercase();
    let valid_email = email.len() <= 120
        && !email.contains(char::is_whitespace)
        && email
            .split_once('@')
            .is_some_and(|(local, domain)| {
                !local.is_empty()
                    && domain
                        .split_once('.')
                        .is_some_and(|(h, tld)| !h.is_empty() && tld.len() >= 2)
            });

    if !valid_email {
        details.insert("email", "Provide a valid contact email address.");
    }

    let channel = raw
        .channel
        .as_deref()
        .unwrap_or("general")
        .trim()
        .to_string();
    if !matches!(
        channel.as_str(),
        "architecture" | "ui-systems" | "edge-ops" | "general"
    ) {
        details.insert("channel", "Select a valid routing channel.");
    }

    let message = raw.message.as_deref().unwrap_or("").trim().to_string();
    if message.len() < 10 || message.len() > 1500 {
        details.insert("message", "Message must be between 10 and 1500 characters.");
    }

    if !details.is_empty() {
        return Err((
            "Validation failed for one or more fields.".to_string(),
            details,
        ));
    }

    Ok(ValidatedDispatchInput {
        name,
        email,
        channel,
        message,
        is_honeypot: false,
    })
}

pub fn generate_telemetry_snapshot(mode: &str, epoch_sec: u64) -> TelemetrySnapshot {
    let base_nodes = [
        ("iad1", "IAD-01", "Washington, D.C.", "us-east", 28, 38),
        ("sfo1", "SFO-02", "San Francisco", "us-west", 14, 40),
        ("lhr1", "LHR-01", "London", "eu-west", 47, 29),
        ("fra1", "FRA-04", "Frankfurt", "eu-central", 52, 31),
        ("sin1", "SIN-02", "Singapore", "ap-south", 78, 58),
        ("hnd1", "HND-01", "Tokyo", "ap-northeast", 86, 39),
        ("gru1", "GRU-01", "São Paulo", "sa-east", 34, 72),
        ("syd1", "SYD-01", "Sydney", "ap-southeast", 89, 78),
    ];

    let wave = ((epoch_sec as f64) / 5.0).sin();
    let mode_factor = match mode {
        "burst" => 2.4,
        "failover" => 1.35,
        _ => 1.0,
    };

    let mut nodes = Vec::with_capacity(base_nodes.len());
    for (idx, (id, code, city, region, x, y)) in base_nodes.iter().enumerate() {
        let jitter = ((epoch_sec as i64 + (idx as i64) * 7) % 9) - 4;
        let base_latency = 8 + (idx as i64) * 3 + (wave * 2.0).round() as i64;
        let is_failover = mode == "failover" && idx == 3;
        let lat_mult = if mode == "burst" {
            1.25
        } else if is_failover {
            1.8
        } else {
            1.0
        };
        let latency_ms = (((base_latency + jitter) as f64) * lat_mult)
            .round()
            .max(4.0) as u32;
        let rps = (((420 + idx * 85 + (((epoch_sec as usize) * 13 + idx * 29) % 140)) as f64)
            * mode_factor)
            .round() as u32;
        let load_mult = if mode == "burst" {
            1.85
        } else if is_failover {
            0.4
        } else {
            1.0
        };
        let load_pct = (((24.0 + (idx as f64) * 5.0 + wave * 6.0) * load_mult).round() as i64)
            .clamp(12, 96) as u32;

        let cache_hit_ratio = if is_failover {
            91.4
        } else if mode == "burst" {
            ((98.6 - ((idx % 3) as f64) * 0.4) * 10.0).round() / 10.0
        } else {
            ((99.4 - ((idx % 3) as f64) * 0.2) * 10.0).round() / 10.0
        };

        let status = if is_failover {
            "REROUTED"
        } else if mode == "burst" && load_pct > 84 {
            "DEGRADED"
        } else {
            "ONLINE"
        };

        nodes.push(EdgeNodeMetric {
            id,
            code,
            city,
            region,
            latency_ms,
            cache_hit_ratio,
            rps,
            status,
            load_pct,
            coords: PopCoords { x: *x, y: *y },
        });
    }

    let total_rps: u32 = nodes.iter().map(|n| n.rps).sum();
    let avg_cache_hit_pct =
        ((nodes.iter().map(|n| n.cache_hit_ratio).sum::<f64>() / nodes.len() as f64) * 100.0)
            .round()
            / 100.0;
    let mut latencies: Vec<u32> = nodes.iter().map(|n| n.latency_ms).collect();
    latencies.sort_unstable();

    let throughput_series = (0..24)
        .map(|i| {
            let t = epoch_sec.saturating_sub((23 - i) * 2) as f64;
            let harmonic = (t / 3.5).sin() * 0.14 + (t / 7.0).cos() * 0.08;
            ((total_rps as f64) * (0.88 + harmonic)).round() as u32
        })
        .collect();

    TelemetrySnapshot {
        ok: true,
        domain: "xeroxviper.tech",
        mode: mode.to_string(),
        sampled_at: format!("{epoch_sec}"),
        summary: TelemetrySummary {
            total_rps,
            avg_cache_hit_pct,
            p50_ms: latencies[latencies.len() / 2],
            p95_ms: latencies[(latencies.len() * 9) / 10],
            p99_ms: ((*latencies.last().unwrap_or(&20) as f64) * 1.15).round() as u32,
            active_pops: nodes.iter().filter(|n| n.status == "ONLINE").count(),
            total_pops: nodes.len(),
        },
        throughput_series,
        nodes,
    }
}

pub fn showcase_registry_payload() -> Value {
    let layers = vec![
        ArchitectureLayer {
            id: "anycast-edge",
            index: "L0",
            name: "Anycast Edge Ingress",
            runtime: "Vercel Global POPs",
            cache_policy: "HTTP/3 + TLS 1.3 0-RTT",
            target_ttfb: "< 12ms",
            summary: "Routes every visitor to the nearest POP over Anycast BGP with automatic TLS termination.",
            guarantees: vec![
                "Zero DNS round-trip penalty across 35+ edge locations",
                "Strict security headers injected at network boundary",
                "Automatic failover between healthy regional clusters",
            ],
        },
        ArchitectureLayer {
            id: "static-cdn-shell",
            index: "L1",
            name: "Immutable Static Shell",
            runtime: "Next.js App Router SSG",
            cache_policy: "max-age=31536000, immutable",
            target_ttfb: "< 8ms",
            summary: "Pre-rendered HTML shell, self-hosted fonts, and hashed JS chunks served directly from Edge CDN.",
            guarantees: vec![
                "Zero server compute required for initial page paint",
                "CLS = 0 via pre-computed font metrics",
                "Automatic code-splitting for interactive modules",
            ],
        },
        ArchitectureLayer {
            id: "rust-serverless",
            index: "L2",
            name: "Rust Native Serverless",
            runtime: "vercel-rust (compiled binary)",
            cache_policy: "no-store / s-maxage=10",
            target_ttfb: "< 15ms",
            summary: "Zero-GC compiled Rust API handlers using serde_json and sha2 for deterministic sub-millisecond compute.",
            guarantees: vec![
                "Memory-safe compiled native machine code",
                "Deterministic JSON validation & bounded payload guards",
                "Sliding-window rate limiting with X-RateLimit headers",
            ],
        },
        ArchitectureLayer {
            id: "swr-cache-shield",
            index: "L3",
            name: "SWR & ETag Cache Shield",
            runtime: "Edge Cache + Conditional 304",
            cache_policy: "s-maxage=60, stale-while-revalidate=300",
            target_ttfb: "< 5ms (HIT)",
            summary: "Serves telemetry and registry payloads instantaneously from edge cache while refreshing in the background.",
            guarantees: vec![
                "304 Not Modified ETag negotiation eliminates redundant bytes",
                "Protects compute budget during traffic surges",
                "Zero stale UI lockups via background revalidation",
            ],
        },
    ];

    json!({
        "ok": true,
        "domain": "xeroxviper.tech",
        "backend": "rust-vercel-runtime",
        "specVersion": "2026.12-rust",
        "architectureLayers": layers,
        "optimizationProfile": {
            "renderStrategy": "SSG Shell + Client Interactive Modules",
            "apiRuntime": "Vercel Native Rust Binaries (vercel-rust)",
            "cacheStrategy": "public, s-maxage=60, stale-while-revalidate=300",
            "conditionalGet": "SHA-256 ETag 304 Not Modified"
        }
    })
}

pub fn elapsed_ms(started: Instant) -> f64 {
    let ms = started.elapsed().as_secs_f64() * 1000.0;
    ((ms * 100.0).round() / 100.0).max(0.05)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sha256_is_deterministic() {
        let a = sha256_hex("xeroxviper.tech");
        let b = sha256_hex("xeroxviper.tech");
        assert_eq!(a.len(), 64);
        assert_eq!(a, b);
    }

    #[test]
    fn parses_vercel_region() {
        assert_eq!(extract_region_from_vercel_id(Some("sin1::abc")), "sin1");
        assert_eq!(extract_region_from_vercel_id(Some("fra1:iad1::xyz")), "fra1");
        assert_eq!(extract_region_from_vercel_id(None), "local-rust");
    }

    #[test]
    fn enforces_rate_limit() {
        let key = format!("test-{}", now_epoch_ms());
        assert!(check_rate_limit(&key, 2, 10_000).allowed);
        assert!(check_rate_limit(&key, 2, 10_000).allowed);
        assert!(!check_rate_limit(&key, 2, 10_000).allowed);
    }

    #[test]
    fn validates_probe_and_dispatch() {
        let ok_probe = validate_probe_input(RawProbeInput {
            target: Some("rust-node-1".to_string()),
            compute_digest: Some(true),
            simulate_work_ms: Some(120.0),
            payload: None,
        })
        .unwrap();
        assert_eq!(ok_probe.simulate_work_ms, 50);

        let bad_probe = validate_probe_input(RawProbeInput {
            target: Some("bad target!".to_string()),
            compute_digest: None,
            simulate_work_ms: None,
            payload: None,
        });
        assert!(bad_probe.is_err());

        let honeypot = validate_dispatch_input(RawDispatchInput {
            name: Some("Bot".to_string()),
            email: Some("bot@example.com".to_string()),
            channel: None,
            message: Some("spam".to_string()),
            website: Some("https://spam.invalid".to_string()),
        })
        .unwrap();
        assert!(honeypot.is_honeypot);
    }

    #[test]
    fn telemetry_snapshot_has_8_nodes() {
        let snap = generate_telemetry_snapshot("burst", 1_796_000_000);
        assert_eq!(snap.nodes.len(), 8);
        assert_eq!(snap.mode, "burst");
    }
}

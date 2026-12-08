interface Bucket {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __campuspulseRateBuckets?: Map<string, Bucket>;
};

function getBuckets(): Map<string, Bucket> {
  if (!globalForRateLimit.__campuspulseRateBuckets) {
    globalForRateLimit.__campuspulseRateBuckets = new Map();
  }
  return globalForRateLimit.__campuspulseRateBuckets;
}

export function extractClientKey(req: Request, scope: string): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = req.headers.get("x-real-ip")?.trim();
  return `${scope}:${forwarded || realIp || "local"}`;
}

/**
 * Simple sliding-window rate limiter protecting public LLM and file-parse endpoints.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const buckets = getBuckets();
  const existing = buckets.get(key) ?? { timestamps: [] };
  const active = existing.timestamps.filter((t) => now - t < windowMs);

  if (active.length >= maxRequests) {
    buckets.set(key, { timestamps: active });
    return { allowed: false, remaining: 0 };
  }

  active.push(now);
  buckets.set(key, { timestamps: active });
  return { allowed: true, remaining: maxRequests - active.length };
}

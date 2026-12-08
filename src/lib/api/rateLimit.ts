interface Bucket {
  timestamps: number[];
  windowMs: number;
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
  // Use only the platform-normalized address; arbitrary X-Forwarded-For chains are client-controlled.
  const platformIp = req.headers.get("x-real-ip")?.trim();
  return `${scope}:${platformIp || "local"}`;
}

const MAX_TRACKED_KEYS = 2000;

/**
 * Simple sliding-window rate limiter protecting public LLM and file-parse endpoints,
 * with stale-bucket pruning to bound memory usage.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const buckets = getBuckets();

  if (buckets.size >= MAX_TRACKED_KEYS && !buckets.has(key)) {
    for (const [bucketKey, bucket] of buckets.entries()) {
      const fresh = bucket.timestamps.filter((t) => now - t < bucket.windowMs);
      if (fresh.length === 0) buckets.delete(bucketKey);
      else buckets.set(bucketKey, { timestamps: fresh, windowMs: bucket.windowMs });
    }
    if (buckets.size >= MAX_TRACKED_KEYS) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey !== undefined) buckets.delete(oldestKey);
    }
  }

  const existing = buckets.get(key) ?? { timestamps: [], windowMs };
  const active = existing.timestamps.filter((t) => now - t < windowMs);

  if (active.length >= maxRequests) {
    buckets.set(key, { timestamps: active, windowMs });
    return { allowed: false, remaining: 0 };
  }

  active.push(now);
  buckets.set(key, { timestamps: active, windowMs });
  return { allowed: true, remaining: maxRequests - active.length };
}

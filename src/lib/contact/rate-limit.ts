interface Options {
  limit: number;
  windowMs: number;
}

/**
 * Counts requests per key in memory. On serverless hosting each instance keeps
 * its own count, so this slows abuse down rather than ruling it out.
 */
export function createRateLimiter({ limit, windowMs }: Options) {
  const hits = new Map<string, number[]>();
  return {
    /** Records a request. Returns false when the key has used up its allowance. */
    allow(key: string, now = Date.now()) {
      for (const [other, times] of hits) {
        if (times[times.length - 1] <= now - windowMs) hits.delete(other);
      }
      const recent = (hits.get(key) ?? []).filter((time) => time > now - windowMs);
      if (recent.length >= limit) return false;
      hits.set(key, [...recent, now]);
      return true;
    },
  };
}

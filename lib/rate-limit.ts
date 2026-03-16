interface Bucket {
  tokens: number;
  lastRefillAt: number;
}

const buckets = new Map<string, Bucket>();

function refillBucket(bucket: Bucket, capacity: number, refillPerSecond: number): Bucket {
  const now = Date.now();
  const elapsedSeconds = Math.max(0, (now - bucket.lastRefillAt) / 1000);
  const refillAmount = elapsedSeconds * refillPerSecond;

  return {
    tokens: Math.min(capacity, bucket.tokens + refillAmount),
    lastRefillAt: now,
  };
}

export function consumeRateLimitToken(
  key: string,
  capacity = 20,
  refillPerSecond = 0.5
): boolean {
  const existing = buckets.get(key) || { tokens: capacity, lastRefillAt: Date.now() };
  const hydrated = refillBucket(existing, capacity, refillPerSecond);

  if (hydrated.tokens < 1) {
    buckets.set(key, hydrated);
    return false;
  }

  buckets.set(key, {
    ...hydrated,
    tokens: hydrated.tokens - 1,
  });

  return true;
}

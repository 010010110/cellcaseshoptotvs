import type { CachePort, CacheStats } from '../../domain/ports/cache.port';

type CacheValue = {
  expiresAt: number;
  value: unknown;
};

export class InMemoryCache implements CachePort {
  private readonly storage = new Map<string, CacheValue>();
  private readonly counters: CacheStats = {
    hits: 0,
    misses: 0,
    sets: 0,
    evictions: 0,
  };

  get<T>(key: string): T | undefined {
    const entry = this.storage.get(key);
    if (!entry) {
      this.counters.misses += 1;
      return undefined;
    }

    if (Date.now() >= entry.expiresAt) {
      this.storage.delete(key);
      this.counters.evictions += 1;
      this.counters.misses += 1;
      return undefined;
    }

    this.counters.hits += 1;
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    this.storage.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    this.counters.sets += 1;
  }

  del(key: string): void {
    if (this.storage.delete(key)) {
      this.counters.evictions += 1;
    }
  }

  stats(): CacheStats {
    return { ...this.counters };
  }
}

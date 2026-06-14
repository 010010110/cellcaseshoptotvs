export type CacheStats = {
  hits: number;
  misses: number;
  sets: number;
  evictions: number;
};

export interface CachePort {
  get<T>(key: string): T | undefined;
  set<T>(key: string, value: T, ttlSeconds: number): void;
  del(key: string): void;
  stats(): CacheStats;
}

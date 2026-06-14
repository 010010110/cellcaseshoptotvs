import { describe, expect, it } from 'vitest';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
import { InMemoryCache } from '../src/infra/cache/in-memory-cache';
describe('InMemoryCache', () => {
    it('should return hit for existing key', () => {
        const cache = new InMemoryCache();
        cache.set('k1', { value: 1 }, 60);
        const data = cache.get('k1');
        expect(data?.value).toBe(1);
        expect(cache.stats().hits).toBe(1);
        expect(cache.stats().misses).toBe(0);
    });
    it('should expire key based on ttl', async () => {
        const cache = new InMemoryCache();
        cache.set('k2', { value: 2 }, 0);
        await sleep(1);
        const data = cache.get('k2');
        expect(data).toBeUndefined();
        expect(cache.stats().misses).toBe(1);
    });
});

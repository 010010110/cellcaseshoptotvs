import assert from 'node:assert/strict';

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
import { InMemoryCache } from '../src/infra/cache/in-memory-cache';

describe('InMemoryCache', () => {
  it('should return hit for existing key', () => {
    const cache = new InMemoryCache();
    cache.set('k1', { value: 1 }, 60);

    const data = cache.get<{ value: number }>('k1');

    assert.equal(data?.value, 1);
    assert.equal(cache.stats().hits, 1);
    assert.equal(cache.stats().misses, 0);
  });

  it('should expire key based on ttl', async () => {
    const cache = new InMemoryCache();
    cache.set('k2', { value: 2 }, 0);
    await sleep(1);

    const data = cache.get<{ value: number }>('k2');

    assert.equal(data, undefined);
    assert.equal(cache.stats().misses, 1);
  });
});

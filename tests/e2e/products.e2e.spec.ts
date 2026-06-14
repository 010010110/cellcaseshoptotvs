import request from 'supertest';
import assert from 'node:assert/strict';
import { createApp } from './helpers/app.helper';
import { metricValue } from './helpers/metrics.helper';

describe('E2E /products', () => {
  it('should return 200 and non-empty product list', async () => {
    const app = await createApp();

    const response = await request(app).get('/products');

    assert.equal(response.status, 200);
    assert.equal(Array.isArray(response.body.data), true);
    assert.ok(response.body.data.length > 0);
  });

  it('should show cache miss on first request and hit on second request', async () => {
    const app = await createApp();

    const before = await request(app).get('/metrics');
    const hitsBefore = metricValue(before.text, 'cache_hits_total');
    const missesBefore = metricValue(before.text, 'cache_miss_total');

    await request(app).get('/products');
    await request(app).get('/products');

    const after = await request(app).get('/metrics');
    const hitsAfter = metricValue(after.text, 'cache_hits_total');
    const missesAfter = metricValue(after.text, 'cache_miss_total');

    assert.ok(missesAfter > missesBefore);
    assert.ok(hitsAfter > hitsBefore);
  });

});

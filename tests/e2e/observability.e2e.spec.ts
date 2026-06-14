import request from 'supertest';
import assert from 'node:assert/strict';
import sinon from 'sinon';
import { buildApp } from '../../src/app';
import { logger } from '../../src/observability/logger';

describe('E2E observability', () => {
  afterEach(() => {
    sinon.restore();
  });

  it('should return request correlation headers', async () => {
    const app = buildApp();

    const response = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'obs-headers')
      .set('x-request-id', 'req-obs-1')
      .set('x-correlation-id', 'corr-obs-1')
      .send({ productId: 'p1', quantity: 1 });

    assert.equal(response.status, 202);
    assert.notEqual(response.headers['x-request-id'], undefined);
    assert.notEqual(response.headers['x-correlation-id'], undefined);
  });

  it('should expose core prometheus metrics', async () => {
    const app = buildApp();

    await request(app).get('/products');
    await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'obs-metrics')
      .send({ productId: 'p2', quantity: 1 });

    const metrics = await request(app).get('/metrics');

    assert.equal(metrics.status, 200);
    assert.ok(metrics.text.includes('cache_hits_total'));
    assert.ok(metrics.text.includes('cache_miss_total'));
    assert.ok(metrics.text.includes('checkout_started_total'));
    assert.ok(metrics.text.includes('checkout_processed_total'));
    assert.ok(metrics.text.includes('checkout_queue_depth'));
  });

  it('should log orderId, requestId and correlationId in worker flow', async () => {
    sinon.stub(Math, 'random').returns(1);
    const infoSpy = sinon.spy(logger, 'info');
    const warnSpy = sinon.spy(logger, 'warn');
    const errorSpy = sinon.spy(logger, 'error');

    const app = buildApp();
    const response = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'obs-logs')
      .set('x-request-id', 'req-log-1')
      .set('x-correlation-id', 'corr-log-1')
      .send({ productId: 'p1', quantity: 1 });

    assert.equal(response.status, 202);

    await new Promise((resolve) => setTimeout(resolve, 100));

    const calls = [
      ...infoSpy.getCalls().map((call) => call.args),
      ...warnSpy.getCalls().map((call) => call.args),
      ...errorSpy.getCalls().map((call) => call.args),
    ];

    const hasCorrelatedLog = calls.some((call) => {
      const firstArg = call[0] as Record<string, unknown> | undefined;
      return (
        !!firstArg
        && firstArg.orderId === response.body.data.orderId
        && firstArg.requestId === 'req-log-1'
        && firstArg.correlationId === 'corr-log-1'
      );
    });

    assert.equal(hasCorrelatedLog, true);
  });
});

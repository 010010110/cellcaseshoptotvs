import request from 'supertest';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app';

describe('API integration', () => {
  const app = buildApp();

  it('should list products', async () => {
    const response = await request(app).get('/products');

    assert.equal(response.status, 200);
    assert.equal(Array.isArray(response.body.data), true);
    assert.ok(response.body.data.length > 0);
  });

  it('should validate idempotency key for checkout', async () => {
    const response = await request(app).post('/checkout').send({
      productId: 'p1',
      quantity: 1,
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, 'MISSING_IDEMPOTENCY_KEY');
  });

  it('should start checkout and get order status', async () => {
    const checkoutResponse = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'order-1')
      .send({ productId: 'p1', quantity: 1 });

    assert.equal(checkoutResponse.status, 202);
    assert.ok(Boolean(checkoutResponse.body.data.orderId));

    const statusResponse = await request(app).get(
      `/orders/${checkoutResponse.body.data.orderId}/status`,
    );

    assert.equal(statusResponse.status, 200);
    assert.equal(statusResponse.body.data.orderId, checkoutResponse.body.data.orderId);
  });

  it('should return same orderId for same idempotency key', async () => {
    const first = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'idem-1')
      .set('x-request-id', 'req-1')
      .set('x-correlation-id', 'corr-1')
      .send({ productId: 'p2', quantity: 1 });

    const second = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'idem-1')
      .set('x-request-id', 'req-2')
      .set('x-correlation-id', 'corr-2')
      .send({ productId: 'p2', quantity: 1 });

    assert.equal(first.status, 202);
    assert.equal(second.status, 202);
    assert.equal(second.body.data.orderId, first.body.data.orderId);
  });
});

import request from 'supertest';
import assert from 'node:assert/strict';
import sinon from 'sinon';
import { createApp, waitForOrderTerminalStatus } from './helpers/app.helper';

describe('E2E /checkout', () => {
  afterEach(() => {
    sinon.restore();
  });

  it('should return 400 when Idempotency-Key header is missing', async () => {
    const app = await createApp();

    const response = await request(app).post('/checkout').send({ productId: 'p1', quantity: 1 });

    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, 'MISSING_IDEMPOTENCY_KEY');
  });

  it('should return 400 for invalid checkout payloads', async () => {
    const app = await createApp();
    const payloads = [
      { productId: '', quantity: 1 },
      { productId: 'p1', quantity: 0 },
      { productId: 'p1', quantity: -1 },
      { productId: 'p1', quantity: 1.5 },
    ];

    for (const payload of payloads) {
      const response = await request(app)
        .post('/checkout')
        .set('Idempotency-Key', `invalid-${Math.random()}`)
        .send(payload);

      assert.equal(response.status, 400);
      assert.equal(response.body.error.code, 'INVALID_PAYLOAD');
    }
  });

  it('should return 404 when product does not exist', async () => {
    const app = await createApp();

    const response = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'missing-product')
      .send({ productId: 'does-not-exist', quantity: 1 });

    assert.equal(response.status, 404);
    assert.equal(response.body.error.code, 'PRODUCT_NOT_FOUND');
  });

  it('should return 409 when stock is insufficient', async () => {
    const app = await createApp();

    const response = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'insufficient-stock')
      .send({ productId: 'p3', quantity: 100 });

    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, 'INSUFFICIENT_STOCK');
  });

  it('should return the same orderId for the same idempotency key', async () => {
    const app = await createApp();

    const first = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'idem-e2e')
      .send({ productId: 'p1', quantity: 1 });

    const second = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'idem-e2e')
      .send({ productId: 'p1', quantity: 1 });

    assert.equal(first.status, 202);
    assert.equal(second.status, 202);
    assert.equal(second.body.data.orderId, first.body.data.orderId);
  });

  it('should keep stable orderId when same idempotency key is reused with different payload', async () => {
    const app = await createApp();

    const first = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'idem-same-key-different-payload')
      .send({ productId: 'p2', quantity: 1 });

    const second = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'idem-same-key-different-payload')
      .send({ productId: 'p1', quantity: 2 });

    assert.equal(first.status, 202);
    assert.equal(second.status, 202);
    assert.equal(second.body.data.orderId, first.body.data.orderId);
  });

  it('should retry and then complete checkout', async () => {
    const app = await createApp();
    sinon.stub(Math, 'random').onFirstCall().returns(0).returns(1);

    const start = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'retry-then-success')
      .send({ productId: 'p2', quantity: 1 });

    assert.equal(start.status, 202);

    const terminal = await waitForOrderTerminalStatus(app, start.body.data.orderId, 4000);
    assert.equal(terminal.status, 'COMPLETED');
    assert.ok(terminal.retryCount >= 1);
  });

  it('should fail terminally after max retries', async () => {
    const app = await createApp();
    sinon.stub(Math, 'random').returns(0);

    const start = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'always-fail')
      .send({ productId: 'p1', quantity: 1 });

    assert.equal(start.status, 202);

    const terminal = await waitForOrderTerminalStatus(app, start.body.data.orderId, 4000);
    assert.equal(terminal.status, 'FAILED');
    assert.equal(terminal.retryCount, 3);
    assert.equal(terminal.errorMessage, 'Max retries reached');
  });
});

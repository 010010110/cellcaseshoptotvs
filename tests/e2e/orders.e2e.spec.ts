import request from 'supertest';
import assert from 'node:assert/strict';
import { createApp, waitForOrderTerminalStatus } from './helpers/app.helper';

describe('E2E /orders/:orderId/status', () => {
  it('should return 404 for unknown orderId', async () => {
    const app = await createApp();

    const response = await request(app).get('/orders/unknown-order/status');

    assert.equal(response.status, 404);
    assert.equal(response.body.error.code, 'ORDER_NOT_FOUND');
  });

  it('should return order status and reach terminal state', async () => {
    const app = await createApp();

    const checkout = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'orders-status-flow')
      .send({ productId: 'p1', quantity: 1 });

    assert.equal(checkout.status, 202);

    const immediate = await request(app).get(`/orders/${checkout.body.data.orderId}/status`);
    assert.equal(immediate.status, 200);
    assert.ok(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'].includes(immediate.body.data.status));

    const terminal = await waitForOrderTerminalStatus(app, checkout.body.data.orderId, 4000);
    assert.ok(['COMPLETED', 'FAILED'].includes(terminal.status));
  });
});

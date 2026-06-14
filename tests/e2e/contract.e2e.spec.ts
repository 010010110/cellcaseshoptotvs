import request from 'supertest';
import assert from 'node:assert/strict';
import { createApp } from './helpers/app.helper';
import { assertRequiredFields, loadOpenApi } from './helpers/openapi.helper';

describe('E2E contract validation against openapi.yaml', () => {
  it('should validate /products success schema', async () => {
    const app = await createApp();
    const doc = loadOpenApi();

    const response = await request(app).get('/products');
    assert.equal(response.status, 200);

    const productSchema = doc.components.schemas.Product;
    for (const product of response.body.data as Array<Record<string, unknown>>) {
      assertRequiredFields(productSchema, product);
    }
  });

  it('should validate checkout error envelope schema', async () => {
    const app = await createApp();
    const doc = loadOpenApi();

    const response = await request(app).post('/checkout').send({ productId: 'p1', quantity: 1 });
    assert.equal(response.status, 400);

    const errorSchema = doc.components.schemas.ErrorEnvelope;
    assertRequiredFields(errorSchema, response.body as Record<string, unknown>);

    assert.notEqual(response.body.error, undefined);
    assert.equal(typeof response.body.error.code, 'string');
    assert.equal(typeof response.body.error.message, 'string');
    assert.equal(typeof response.body.requestId, 'string');
    assert.equal(typeof response.body.correlationId, 'string');
  });

  it('should validate order status schema', async () => {
    const app = await createApp();
    const doc = loadOpenApi();

    const checkout = await request(app)
      .post('/checkout')
      .set('Idempotency-Key', 'contract-order-status')
      .send({ productId: 'p1', quantity: 1 });

    assert.equal(checkout.status, 202);

    const response = await request(app).get(`/orders/${checkout.body.data.orderId}/status`);
    assert.equal(response.status, 200);

    const orderStatusSchema = doc.components.schemas.OrderStatusResponse;
    assertRequiredFields(orderStatusSchema, response.body.data as Record<string, unknown>);
  });
});

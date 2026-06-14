import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
describe('API integration', () => {
    const app = buildApp();
    it('should list products', async () => {
        const response = await request(app).get('/products');
        expect(response.status).toBe(200);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
    });
    it('should validate idempotency key for checkout', async () => {
        const response = await request(app).post('/checkout').send({
            productId: 'p1',
            quantity: 1,
        });
        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('MISSING_IDEMPOTENCY_KEY');
    });
    it('should start checkout and get order status', async () => {
        const checkoutResponse = await request(app)
            .post('/checkout')
            .set('Idempotency-Key', 'order-1')
            .send({ productId: 'p1', quantity: 1 });
        expect(checkoutResponse.status).toBe(202);
        expect(checkoutResponse.body.data.orderId).toBeTruthy();
        const statusResponse = await request(app).get(`/orders/${checkoutResponse.body.data.orderId}/status`);
        expect(statusResponse.status).toBe(200);
        expect(statusResponse.body.data.orderId).toBe(checkoutResponse.body.data.orderId);
    });
});

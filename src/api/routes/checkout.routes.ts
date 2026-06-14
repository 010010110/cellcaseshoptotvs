import { Router } from 'express';
import { z } from 'zod';
import { StartCheckoutUseCase } from '../../application/use-cases/start-checkout.use-case';
import { HttpError } from '../../shared/http-errors';

const checkoutBodySchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1),
});

export const buildCheckoutRoutes = (startCheckoutUseCase: StartCheckoutUseCase): Router => {
  const router = Router();

  router.post('/checkout', async (req, res, next) => {
    try {
      const parsed = checkoutBodySchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, 'Invalid request payload', 'INVALID_PAYLOAD');
      }

      const idempotencyKey = String(req.headers['idempotency-key'] ?? '');
      if (!idempotencyKey) {
        throw new HttpError(400, 'Missing Idempotency-Key header', 'MISSING_IDEMPOTENCY_KEY');
      }

      const output = await startCheckoutUseCase.execute({
        idempotencyKey,
        productId: parsed.data.productId,
        quantity: parsed.data.quantity,
        requestId: String(req.headers['x-request-id'] ?? ''),
        correlationId: String(req.headers['x-correlation-id'] ?? ''),
      });

      res.status(202).json({
        data: {
          orderId: output.orderId,
          status: output.status,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'PRODUCT_NOT_FOUND') {
        next(new HttpError(404, 'Product not found', 'PRODUCT_NOT_FOUND'));
        return;
      }

      if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') {
        next(new HttpError(409, 'Insufficient stock', 'INSUFFICIENT_STOCK'));
        return;
      }

      next(error);
    }
  });

  return router;
};

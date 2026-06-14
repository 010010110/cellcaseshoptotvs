import { Router } from 'express';
import { GetOrderStatusUseCase } from '../../application/use-cases/get-order-status.use-case';
import { HttpError } from '../../shared/http-errors';

export const buildOrdersRoutes = (getOrderStatusUseCase: GetOrderStatusUseCase): Router => {
  const router = Router();

  router.get('/orders/:orderId/status', async (req, res, next) => {
    try {
      const output = await getOrderStatusUseCase.execute(req.params.orderId);
      res.status(200).json({ data: output });
    } catch (error) {
      if (error instanceof Error && error.message === 'ORDER_NOT_FOUND') {
        next(new HttpError(404, 'Order not found', 'ORDER_NOT_FOUND'));
        return;
      }

      next(error);
    }
  });

  return router;
};

import { Router } from 'express';
import { GetProductsUseCase } from '../../application/use-cases/get-products.use-case';

export const buildProductsRoutes = (getProductsUseCase: GetProductsUseCase): Router => {
  const router = Router();

  router.get('/products', async (_req, res, next) => {
    try {
      const products = await getProductsUseCase.execute();
      res.status(200).json({ data: products });
    } catch (error) {
      next(error);
    }
  });

  return router;
};

import express, { type Express } from 'express';
import { resolve } from 'node:path';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import { env } from './config/env';
import { GetOrderStatusUseCase } from './application/use-cases/get-order-status.use-case';
import { GetProductsUseCase } from './application/use-cases/get-products.use-case';
import { StartCheckoutUseCase } from './application/use-cases/start-checkout.use-case';
import { buildCheckoutRoutes } from './api/routes/checkout.routes';
import { buildOrdersRoutes } from './api/routes/orders.routes';
import { buildProductsRoutes } from './api/routes/products.routes';
import { errorHandlerMiddleware } from './api/middlewares/error-handler.middleware';
import { metricsMiddleware } from './api/middlewares/metrics.middleware';
import { requestContextMiddleware } from './api/middlewares/request-context.middleware';
import { InMemoryCache } from './infra/cache/in-memory-cache';
import { KeyedMutex } from './infra/concurrency/keyed-mutex';
import { InMemoryMessageBus } from './infra/messaging/in-memory-bus';
import { InMemoryOrderRepository } from './infra/repositories/in-memory-order.repository';
import { InMemoryProductRepository } from './infra/repositories/in-memory-product.repository';
import { CheckoutWorker } from './infra/workers/checkout.worker';
import { metricsRegistry } from './observability/metrics';
import { StubTracer } from './observability/tracing';

const openApiSpec = YAML.load(resolve(process.cwd(), 'openapi.yaml'));

export const buildApp = (): Express => {
  const app = express();
  app.use(express.json());
  app.use(requestContextMiddleware);
  app.use(metricsMiddleware);

  const cache = new InMemoryCache();
  const productRepository = new InMemoryProductRepository();
  const orderRepository = new InMemoryOrderRepository();
  const bus = new InMemoryMessageBus();
  const mutex = new KeyedMutex();
  const tracer = new StubTracer();

  const getProductsUseCase = new GetProductsUseCase(cache, productRepository, env.cacheTtlSeconds, tracer);
  const startCheckoutUseCase = new StartCheckoutUseCase(productRepository, orderRepository, bus, mutex, tracer);
  const getOrderStatusUseCase = new GetOrderStatusUseCase(orderRepository);

  const checkoutWorker = new CheckoutWorker(
    bus,
    orderRepository,
    tracer,
    env.workerMaxRetries,
    env.workerFailureRate,
  );
  checkoutWorker.start();

  app.use(buildProductsRoutes(getProductsUseCase));
  app.use(buildCheckoutRoutes(startCheckoutUseCase));
  app.use(buildOrdersRoutes(getOrderStatusUseCase));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get('/metrics', async (_req, res) => {
    res.setHeader('Content-Type', metricsRegistry.contentType);
    res.end(await metricsRegistry.metrics());
  });

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use(errorHandlerMiddleware);

  return app;
};

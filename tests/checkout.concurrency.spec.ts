import assert from 'node:assert/strict';
import { StartCheckoutUseCase } from '../src/application/use-cases/start-checkout.use-case';
import { KeyedMutex } from '../src/infra/concurrency/keyed-mutex';
import { InMemoryMessageBus } from '../src/infra/messaging/in-memory-bus';
import { InMemoryOrderRepository } from '../src/infra/repositories/in-memory-order.repository';
import { InMemoryProductRepository } from '../src/infra/repositories/in-memory-product.repository';
import { StubTracer } from '../src/observability/tracing';

describe('StartCheckoutUseCase concurrency', () => {
  it('should not oversell stock under concurrent requests', async () => {
    const productRepository = new InMemoryProductRepository();
    const orderRepository = new InMemoryOrderRepository();
    const messageBus = new InMemoryMessageBus();
    const mutex = new KeyedMutex();
    const tracer = new StubTracer();

    const useCase = new StartCheckoutUseCase(productRepository, orderRepository, messageBus, mutex, tracer);

    const tasks = Array.from({ length: 30 }, (_, index) => {
      return useCase.execute({
        idempotencyKey: `key-${index}`,
        productId: 'p3',
        quantity: 1,
        requestId: `req-${index}`,
        correlationId: `corr-${index}`,
      }).then(
        (result) => ({ ok: true, result }),
        (error: unknown) => ({ ok: false, error }),
      );
    });

    const results = await Promise.all(tasks);
    const successCount = results.filter((r) => r.ok).length;
    const failCount = results.filter((r) => !r.ok).length;

    const product = await productRepository.findById('p3');

    assert.equal(successCount, 15);
    assert.equal(failCount, 15);
    assert.equal(product?.stock, 0);
  });
});

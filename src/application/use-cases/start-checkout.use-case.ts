import { randomUUID } from 'node:crypto';
import type { Order } from '../../domain/entities/order';
import type { MessageBusPort } from '../../domain/ports/message-bus.port';
import type { OrderRepositoryPort } from '../../domain/ports/order-repository.port';
import type { ProductRepositoryPort } from '../../domain/ports/product-repository.port';
import type { TracerPort } from '../../domain/ports/tracer.port';
import { checkoutStartedCounter } from '../../observability/metrics';
import { KeyedMutex } from '../../infra/concurrency/keyed-mutex';

export type StartCheckoutInput = {
  idempotencyKey: string;
  productId: string;
  quantity: number;
  requestId: string;
  correlationId: string;
};

export type StartCheckoutOutput = {
  orderId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
};

export class StartCheckoutUseCase {
  constructor(
    private readonly productRepository: ProductRepositoryPort,
    private readonly orderRepository: OrderRepositoryPort,
    private readonly messageBus: MessageBusPort,
    private readonly mutex: KeyedMutex,
    private readonly tracer: TracerPort,
  ) {}

  async execute(input: StartCheckoutInput): Promise<StartCheckoutOutput> {
    const span = this.tracer.startSpan('start_checkout', {
      idempotencyKey: input.idempotencyKey,
      productId: input.productId,
      quantity: input.quantity,
      requestId: input.requestId,
      correlationId: input.correlationId,
    });

    try {
      const existing = await this.orderRepository.findByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        return {
          orderId: existing.id,
          status: existing.status,
        };
      }

      return await this.mutex.withLock(input.productId, async () => {
        const product = await this.productRepository.findById(input.productId);
        if (!product) {
          throw new Error('PRODUCT_NOT_FOUND');
        }

        const reserved = await this.productRepository.reserveStock(input.productId, input.quantity);
        if (!reserved) {
          throw new Error('INSUFFICIENT_STOCK');
        }

        const order: Order = {
          id: randomUUID(),
          idempotencyKey: input.idempotencyKey,
          item: {
            productId: input.productId,
            quantity: input.quantity,
          },
          totalCents: product.priceCents * input.quantity,
          status: 'PENDING',
          retryCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        await this.orderRepository.create(order);
        this.messageBus.publishCheckout({
          orderId: order.id,
          requestId: input.requestId,
          correlationId: input.correlationId,
        });
        checkoutStartedCounter.inc();

        return {
          orderId: order.id,
          status: order.status,
        };
      });
    } finally {
      span.end();
    }
  }
}

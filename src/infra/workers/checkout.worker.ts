import type { MessageBusPort } from '../../domain/ports/message-bus.port';
import type { OrderRepositoryPort } from '../../domain/ports/order-repository.port';
import type { TracerPort } from '../../domain/ports/tracer.port';
import { checkoutProcessedCounter, checkoutProcessingDuration } from '../../observability/metrics';
import { logger } from '../../observability/logger';

export class CheckoutWorker {
  constructor(
    private readonly bus: MessageBusPort,
    private readonly orderRepository: OrderRepositoryPort,
    private readonly tracer: TracerPort,
    private readonly maxRetries: number,
    private readonly failureRate: number,
  ) {}

  start(): void {
    this.bus.consumeCheckout(async ({ orderId, requestId, correlationId }) => {
      const span = this.tracer.startSpan('checkout_worker', { orderId, requestId, correlationId });
      const stopTimer = checkoutProcessingDuration.startTimer();

      try {
        await this.orderRepository.updateStatus(orderId, 'PROCESSING');
        const order = await this.orderRepository.findById(orderId);
        if (!order) {
          return;
        }

        const shouldFail = Math.random() < this.failureRate;
        if (shouldFail && order.retryCount < this.maxRetries) {
          await this.orderRepository.incrementRetry(orderId);
          await this.orderRepository.updateStatus(orderId, 'PENDING', 'Temporary ERP timeout');
          this.bus.publishCheckout({ orderId, requestId, correlationId });
          checkoutProcessedCounter.labels('retry').inc();
          logger.warn(
            { orderId, requestId, correlationId, retryCount: order.retryCount + 1 },
            'Checkout retry scheduled',
          );
          return;
        }

        if (shouldFail) {
          await this.orderRepository.updateStatus(orderId, 'FAILED', 'Max retries reached');
          checkoutProcessedCounter.labels('failed').inc();
          logger.error({ orderId, requestId, correlationId }, 'Checkout marked as failed');
          return;
        }

        await this.orderRepository.updateStatus(orderId, 'COMPLETED');
        checkoutProcessedCounter.labels('completed').inc();
        logger.info({ orderId, requestId, correlationId }, 'Checkout completed');
      } finally {
        stopTimer();
        span.end();
      }
    });
  }
}

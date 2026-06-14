import type { CheckoutMessage, MessageBusPort } from '../../domain/ports/message-bus.port';
import { queueDepthGauge } from '../../observability/metrics';

export class InMemoryMessageBus implements MessageBusPort {
  private readonly queue: CheckoutMessage[] = [];
  private consumer?: (message: CheckoutMessage) => Promise<void>;

  publishCheckout(message: CheckoutMessage): void {
    this.queue.push(message);
    queueDepthGauge.set(this.queue.length);
    void this.drain();
  }

  consumeCheckout(handler: (message: CheckoutMessage) => Promise<void>): void {
    this.consumer = handler;
    void this.drain();
  }

  queueSize(): number {
    return this.queue.length;
  }

  private async drain(): Promise<void> {
    if (!this.consumer) {
      return;
    }

    while (this.queue.length > 0) {
      const item = this.queue.shift();
      queueDepthGauge.set(this.queue.length);
      if (!item) {
        continue;
      }

      await this.consumer(item);
    }
  }
}

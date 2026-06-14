export type CheckoutMessage = {
  orderId: string;
  requestId: string;
  correlationId: string;
};

export interface MessageBusPort {
  publishCheckout(message: CheckoutMessage): void;
  consumeCheckout(handler: (message: CheckoutMessage) => Promise<void>): void;
  queueSize(): number;
}

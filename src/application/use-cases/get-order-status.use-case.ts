import type { OrderStatus } from '../../domain/entities/order';
import type { OrderRepositoryPort } from '../../domain/ports/order-repository.port';

export type GetOrderStatusOutput = {
  orderId: string;
  status: OrderStatus;
  retryCount: number;
  errorMessage?: string;
};

export class GetOrderStatusUseCase {
  constructor(private readonly orderRepository: OrderRepositoryPort) {}

  async execute(orderId: string): Promise<GetOrderStatusOutput> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    return {
      orderId: order.id,
      status: order.status,
      retryCount: order.retryCount,
      errorMessage: order.errorMessage,
    };
  }
}

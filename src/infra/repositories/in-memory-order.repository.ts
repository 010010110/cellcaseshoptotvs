import type { Order, OrderStatus } from '../../domain/entities/order';
import type { OrderRepositoryPort } from '../../domain/ports/order-repository.port';

const now = (): string => new Date().toISOString();

export class InMemoryOrderRepository implements OrderRepositoryPort {
  private readonly ordersById = new Map<string, Order>();
  private readonly idempotencyToOrder = new Map<string, string>();

  async findById(orderId: string): Promise<Order | undefined> {
    return this.ordersById.get(orderId);
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<Order | undefined> {
    const orderId = this.idempotencyToOrder.get(idempotencyKey);
    if (!orderId) {
      return undefined;
    }

    return this.ordersById.get(orderId);
  }

  async create(order: Order): Promise<void> {
    this.ordersById.set(order.id, order);
    this.idempotencyToOrder.set(order.idempotencyKey, order.id);
  }

  async updateStatus(orderId: string, status: OrderStatus, errorMessage?: string): Promise<Order | undefined> {
    const order = this.ordersById.get(orderId);
    if (!order) {
      return undefined;
    }

    const updated: Order = {
      ...order,
      status,
      errorMessage,
      updatedAt: now(),
    };

    this.ordersById.set(orderId, updated);
    return updated;
  }

  async incrementRetry(orderId: string): Promise<Order | undefined> {
    const order = this.ordersById.get(orderId);
    if (!order) {
      return undefined;
    }

    const updated: Order = {
      ...order,
      retryCount: order.retryCount + 1,
      updatedAt: now(),
    };

    this.ordersById.set(orderId, updated);
    return updated;
  }
}

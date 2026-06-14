import type { Order, OrderStatus } from '../entities/order';

export interface OrderRepositoryPort {
  findById(orderId: string): Promise<Order | undefined>;
  findByIdempotencyKey(idempotencyKey: string): Promise<Order | undefined>;
  create(order: Order): Promise<void>;
  updateStatus(orderId: string, status: OrderStatus, errorMessage?: string): Promise<Order | undefined>;
  incrementRetry(orderId: string): Promise<Order | undefined>;
}

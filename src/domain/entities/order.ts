export type OrderStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type OrderItem = {
  productId: string;
  quantity: number;
};

export type Order = {
  id: string;
  idempotencyKey: string;
  item: OrderItem;
  totalCents: number;
  status: OrderStatus;
  retryCount: number;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
};

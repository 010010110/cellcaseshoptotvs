import type { Product } from '../entities/product';

export interface ProductRepositoryPort {
  list(): Promise<Product[]>;
  findById(productId: string): Promise<Product | undefined>;
  reserveStock(productId: string, quantity: number): Promise<boolean>;
}

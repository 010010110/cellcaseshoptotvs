import type { Product } from '../../domain/entities/product';
import type { ProductRepositoryPort } from '../../domain/ports/product-repository.port';

const now = (): string => new Date().toISOString();

export class InMemoryProductRepository implements ProductRepositoryPort {
  private readonly products = new Map<string, Product>([
    ['p1', { id: 'p1', name: 'Case Premium', priceCents: 12990, stock: 25, updatedAt: now() }],
    ['p2', { id: 'p2', name: 'Pelicula Anti-impacto', priceCents: 5990, stock: 60, updatedAt: now() }],
    ['p3', { id: 'p3', name: 'Carregador Turbo 45W', priceCents: 18990, stock: 15, updatedAt: now() }],
  ]);

  async list(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async findById(productId: string): Promise<Product | undefined> {
    return this.products.get(productId);
  }

  async reserveStock(productId: string, quantity: number): Promise<boolean> {
    const product = this.products.get(productId);
    if (!product) {
      return false;
    }

    if (product.stock < quantity) {
      return false;
    }

    this.products.set(productId, {
      ...product,
      stock: product.stock - quantity,
      updatedAt: now(),
    });

    return true;
  }
}

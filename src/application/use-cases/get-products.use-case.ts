import type { Product } from '../../domain/entities/product';
import type { CachePort } from '../../domain/ports/cache.port';
import type { ProductRepositoryPort } from '../../domain/ports/product-repository.port';
import type { TracerPort } from '../../domain/ports/tracer.port';
import { cacheHitCounter, cacheMissCounter } from '../../observability/metrics';

const PRODUCTS_CACHE_KEY = 'products:catalog';

export class GetProductsUseCase {
  constructor(
    private readonly cache: CachePort,
    private readonly productRepository: ProductRepositoryPort,
    private readonly cacheTtlSeconds: number,
    private readonly tracer: TracerPort,
  ) {}

  async execute(): Promise<Product[]> {
    const span = this.tracer.startSpan('get_products');
    const cacheSpan = this.tracer.startSpan('cache_get_products', { key: PRODUCTS_CACHE_KEY });
    const cached = this.cache.get<Product[]>(PRODUCTS_CACHE_KEY);
    cacheSpan.end();
    if (cached) {
      cacheHitCounter.inc();
      span.end();
      return cached;
    }

    cacheMissCounter.inc();
    const repoSpan = this.tracer.startSpan('repo_list_products');
    const products = await this.productRepository.list();
    repoSpan.end();

    const setCacheSpan = this.tracer.startSpan('cache_set_products', {
      key: PRODUCTS_CACHE_KEY,
      ttlSeconds: this.cacheTtlSeconds,
    });
    this.cache.set(PRODUCTS_CACHE_KEY, products, this.cacheTtlSeconds);
    setCacheSpan.end();
    span.end();
    return products;
  }
}

import { Counter, Gauge, Histogram, Registry, collectDefaultMetrics } from 'prom-client';

export const metricsRegistry = new Registry();
collectDefaultMetrics({ register: metricsRegistry });

export const cacheHitCounter = new Counter({
  name: 'cache_hits_total',
  help: 'Total cache hits',
  registers: [metricsRegistry],
});

export const cacheMissCounter = new Counter({
  name: 'cache_miss_total',
  help: 'Total cache misses',
  registers: [metricsRegistry],
});

export const checkoutStartedCounter = new Counter({
  name: 'checkout_started_total',
  help: 'Total checkouts started',
  registers: [metricsRegistry],
});

export const checkoutProcessedCounter = new Counter({
  name: 'checkout_processed_total',
  help: 'Total checkouts processed',
  labelNames: ['status'],
  registers: [metricsRegistry],
});

export const checkoutProcessingDuration = new Histogram({
  name: 'checkout_processing_duration_ms',
  help: 'Checkout processing duration in milliseconds',
  buckets: [10, 25, 50, 100, 250, 500, 1000],
  registers: [metricsRegistry],
});

export const queueDepthGauge = new Gauge({
  name: 'checkout_queue_depth',
  help: 'Current checkout queue depth',
  registers: [metricsRegistry],
});

export const lockContentionCounter = new Counter({
  name: 'stock_lock_contention_total',
  help: 'Times a stock lock was contended',
  registers: [metricsRegistry],
});

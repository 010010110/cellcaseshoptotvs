export const env = {
  appName: 'casecellshop-backend',
  port: Number(process.env.PORT ?? 3000),
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS ?? 30),
  workerPollIntervalMs: Number(process.env.WORKER_POLL_INTERVAL_MS ?? 50),
  workerMaxRetries: Number(process.env.WORKER_MAX_RETRIES ?? 3),
  workerFailureRate: Number(process.env.WORKER_FAILURE_RATE ?? 0.1),
};

import { env } from './config/env';
import { logger } from './observability/logger';
import { buildApp } from './app';

const app = buildApp();

app.listen(env.port, () => {
  logger.info({ port: env.port }, 'Server listening');
});

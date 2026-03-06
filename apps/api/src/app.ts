/**
 * Fastify 应用实例
 */
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
        },
      },
    },
  });

  // 安全插件
  await app.register(helmet);

  // CORS
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN || '*',
  });

  // 限流
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // 健康检查
  app.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  return app;
}

/**
 * Fastify 应用实例
 */
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import * as Sentry from '@sentry/node';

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

  // 注册路由
  const { authRoutes } = await import('./routes/auth');
  await app.register(authRoutes);

  const { exchangeRoutes } = await import('./routes/exchange');
  await app.register(exchangeRoutes);

  const { strategyRoutes } = await import('./routes/strategy');
  await app.register(strategyRoutes);

  const { credentialsRoutes } = await import('./routes/credentials');
  await app.register(credentialsRoutes);

  const { gridRoutes } = await import('./routes/grid');
  await app.register(gridRoutes);

  // 健康检查
  app.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // Sentry 测试端点（仅开发环境）
  if (process.env.NODE_ENV !== 'production') {
    app.get('/debug-sentry', async () => {
      throw new Error('Sentry 测试错误');
    });
  }

  // 全局错误处理
  app.setErrorHandler((error, _request, reply) => {
    // 发送错误到 Sentry
    Sentry.captureException(error);

    app.log.error(error);

    reply.status(500).send({
      error: 'Internal Server Error',
      message: process.env.NODE_ENV === 'production' ? 'An error occurred' : (error as Error).message,
    });
  });

  return app;
}

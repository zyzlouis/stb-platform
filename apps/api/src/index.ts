/**
 * STB API Server
 * 交易自动化平台后端服务
 */
import { initSentry } from './sentry';
import { buildApp } from './app';

// 初始化 Sentry（必须在最开始）
initSentry();

const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || '0.0.0.0';

async function start() {
  try {
    const app = await buildApp();

    await app.listen({ port: PORT, host: HOST });

    console.log(`🚀 STB API Server running on http://${HOST}:${PORT}`);
    console.log(`📊 Health check: http://${HOST}:${PORT}/health`);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

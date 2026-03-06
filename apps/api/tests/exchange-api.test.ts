/**
 * 交易所 API 路由测试
 */
import { buildApp } from '../src/app';
import type { FastifyInstance } from 'fastify';

describe('Exchange API Routes', () => {
  let app: FastifyInstance | undefined;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /api/exchange/test-connection', () => {
    test('应该拒绝缺少参数的请求', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/test-connection',
        payload: {
          exchange: 'binance',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('缺少必要参数');
    });

    test('应该拒绝不支持的交易所', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/test-connection',
        payload: {
          exchange: 'kraken',
          apiKey: 'test',
          secret: 'test',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('不支持的交易所');
    });

    test('应该拒绝无效的 API 凭证', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/test-connection',
        payload: {
          exchange: 'binance',
          apiKey: 'invalid_key',
          secret: 'invalid_secret',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
    }, 15000);

    test('应该接受有效的交易所名称', async () => {
      if (!app) throw new Error('App not initialized');

      // 这个测试会失败（因为我们没有真实的 API Key）
      // 但它验证了路由的基本结构
      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/test-connection',
        payload: {
          exchange: 'okx',
          apiKey: 'test_key',
          secret: 'test_secret',
        },
      });

      // 应该返回 401（无效凭证）而不是 400（参数错误）
      expect(response.statusCode).toBe(401);
    }, 15000);
  });
});

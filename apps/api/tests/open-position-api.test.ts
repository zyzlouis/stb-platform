/**
 * 开仓流程 API 路由测试
 */
import { buildApp } from '../src/app';
import type { FastifyInstance } from 'fastify';

describe('Open Position API Routes', () => {
  let app: FastifyInstance | undefined;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /api/strategy/open-position', () => {
    test('应该拒绝缺少参数的请求', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/strategy/open-position',
        payload: {
          exchange: 'binance',
          apiKey: 'test',
          secret: 'test',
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
        url: '/api/strategy/open-position',
        payload: {
          exchange: 'kraken',
          apiKey: 'test',
          secret: 'test',
          symbol: 'BTC/USDT',
          amount: 500,
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('不支持的交易所');
    });

    test('应该拒绝不支持的交易对', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/strategy/open-position',
        payload: {
          exchange: 'binance',
          apiKey: 'test',
          secret: 'test',
          symbol: 'DOGE/USDT',
          amount: 500,
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('不支持的交易对');
    });

    test('应该拒绝金额过小的请求', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/strategy/open-position',
        payload: {
          exchange: 'binance',
          apiKey: 'test',
          secret: 'test',
          symbol: 'BTC/USDT',
          amount: 5,
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('不能小于 10 USDT');
    });

    test('应该接受有效的参数', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/strategy/open-position',
        payload: {
          exchange: 'binance',
          apiKey: 'invalid_key',
          secret: 'invalid_secret',
          symbol: 'BTC/USDT',
          amount: 500,
        },
      });

      // 应该返回 500（交易失败）而不是 400（参数错误）
      expect(response.statusCode).toBe(500);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
    }, 20000);
  });
});

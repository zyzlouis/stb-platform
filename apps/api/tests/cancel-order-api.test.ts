/**
 * 撤销订单 API 路由测试
 */
import { buildApp } from '../src/app';
import type { FastifyInstance } from 'fastify';

describe('Cancel Order API Routes', () => {
  let app: FastifyInstance | undefined;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /api/exchange/cancel-order', () => {
    test('应该拒绝缺少参数的请求', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/cancel-order',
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
        url: '/api/exchange/cancel-order',
        payload: {
          exchange: 'kraken',
          apiKey: 'test',
          secret: 'test',
          orderId: 'order123',
          symbol: 'BTC/USDT',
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
        url: '/api/exchange/cancel-order',
        payload: {
          exchange: 'binance',
          apiKey: 'test',
          secret: 'test',
          orderId: 'order123',
          symbol: 'DOGE/USDT',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('不支持的交易对');
    });

    test('应该接受有效的参数', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/cancel-order',
        payload: {
          exchange: 'binance',
          apiKey: 'invalid_key',
          secret: 'invalid_secret',
          orderId: 'order123',
          symbol: 'BTC/USDT',
        },
      });

      // 应该返回 500（交易失败）而不是 400（参数错误）
      expect(response.statusCode).toBe(500);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
    }, 15000);
  });
});

/**
 * 止损单 API 路由测试
 */
import { buildApp } from '../src/app';
import type { FastifyInstance } from 'fastify';

describe('Stop Loss Order API Routes', () => {
  let app: FastifyInstance | undefined;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /api/exchange/stop-loss-order', () => {
    test('应该拒绝缺少参数的请求', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/stop-loss-order',
        payload: {
          exchange: 'binance',
          apiKey: 'test',
          secret: 'test',
          symbol: 'BTC/USDT',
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
        url: '/api/exchange/stop-loss-order',
        payload: {
          exchange: 'kraken',
          apiKey: 'test',
          secret: 'test',
          symbol: 'BTC/USDT',
          amount: 0.001,
          stopPrice: 50000,
          limitPrice: 49900,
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
        url: '/api/exchange/stop-loss-order',
        payload: {
          exchange: 'binance',
          apiKey: 'test',
          secret: 'test',
          symbol: 'DOGE/USDT',
          amount: 0.001,
          stopPrice: 50000,
          limitPrice: 49900,
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('不支持的交易对');
    });

    test('应该拒绝数量为 0 或负数的请求', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/stop-loss-order',
        payload: {
          exchange: 'binance',
          apiKey: 'test',
          secret: 'test',
          symbol: 'BTC/USDT',
          amount: 0,
          stopPrice: 50000,
          limitPrice: 49900,
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('必须大于 0');
    });

    test('应该拒绝限价高于止损价的请求', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/stop-loss-order',
        payload: {
          exchange: 'binance',
          apiKey: 'test',
          secret: 'test',
          symbol: 'BTC/USDT',
          amount: 0.001,
          stopPrice: 50000,
          limitPrice: 50100,
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('限价价格应该低于或等于止损价格');
    });

    test('应该接受有效的参数', async () => {
      if (!app) throw new Error('App not initialized');

      const response = await app.inject({
        method: 'POST',
        url: '/api/exchange/stop-loss-order',
        payload: {
          exchange: 'binance',
          apiKey: 'invalid_key',
          secret: 'invalid_secret',
          symbol: 'BTC/USDT',
          amount: 0.001,
          stopPrice: 50000,
          limitPrice: 49900,
        },
      });

      // 应该返回 500（交易失败）而不是 400（参数错误）
      expect(response.statusCode).toBe(500);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
    }, 15000);
  });
});

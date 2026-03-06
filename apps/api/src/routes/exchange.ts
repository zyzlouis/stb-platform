/**
 * 交易所 API 路由
 */
import { FastifyInstance } from 'fastify';
import { fetchBalance, marketBuy, marketSell } from '../services/exchange';
import type { ExchangeName } from '../services/exchange';

export async function exchangeRoutes(app: FastifyInstance) {
  /**
   * POST /api/exchange/test-connection
   * 测试交易所 API 连接
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      apiKey: string;
      secret: string;
    };
  }>('/api/exchange/test-connection', async (request, reply) => {
    const { exchange, apiKey, secret } = request.body;

    // 验证参数
    if (!exchange || !apiKey || !secret) {
      return reply.status(400).send({
        success: false,
        message: '缺少必要参数：exchange, apiKey, secret',
      });
    }

    if (exchange !== 'binance' && exchange !== 'okx') {
      return reply.status(400).send({
        success: false,
        message: '不支持的交易所，仅支持 binance 和 okx',
      });
    }

    try {
      // 测试连接并获取余额
      const balance = await fetchBalance(exchange, { apiKey, secret });

      return {
        success: true,
        message: `连接成功，账户有 ${Object.keys(balance).length} 种资产`,
        balance,
      };
    } catch (error) {
      return reply.status(401).send({
        success: false,
        message: error instanceof Error ? error.message : '连接失败',
      });
    }
  });

  /**
   * POST /api/exchange/market-buy
   * 市价买入
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      apiKey: string;
      secret: string;
      symbol: string;
      amount: number;
    };
  }>('/api/exchange/market-buy', async (request, reply) => {
    const { exchange, apiKey, secret, symbol, amount } = request.body;

    // 验证参数
    if (!exchange || !apiKey || !secret || !symbol || !amount) {
      return reply.status(400).send({
        success: false,
        message: '缺少必要参数：exchange, apiKey, secret, symbol, amount',
      });
    }

    if (exchange !== 'binance' && exchange !== 'okx') {
      return reply.status(400).send({
        success: false,
        message: '不支持的交易所，仅支持 binance 和 okx',
      });
    }

    // 验证交易对
    const supportedSymbols = ['BTC/USDT', 'ETH/USDT'];
    if (!supportedSymbols.includes(symbol)) {
      return reply.status(400).send({
        success: false,
        message: `不支持的交易对，仅支持 ${supportedSymbols.join(', ')}`,
      });
    }

    // 验证金额
    if (amount < 10) {
      return reply.status(400).send({
        success: false,
        message: '买入金额不能小于 10 USDT',
      });
    }

    try {
      const result = await marketBuy(exchange, { apiKey, secret }, symbol, amount);

      return {
        success: true,
        message: '市价买入成功',
        order: result,
      };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '买入失败',
      });
    }
  });

  /**
   * POST /api/exchange/market-sell
   * 市价卖出
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      apiKey: string;
      secret: string;
      symbol: string;
      amount: number;
    };
  }>('/api/exchange/market-sell', async (request, reply) => {
    const { exchange, apiKey, secret, symbol, amount } = request.body;

    // 验证参数
    if (!exchange || !apiKey || !secret || !symbol || amount === undefined) {
      return reply.status(400).send({
        success: false,
        message: '缺少必要参数：exchange, apiKey, secret, symbol, amount',
      });
    }

    if (exchange !== 'binance' && exchange !== 'okx') {
      return reply.status(400).send({
        success: false,
        message: '不支持的交易所，仅支持 binance 和 okx',
      });
    }

    // 验证交易对
    const supportedSymbols = ['BTC/USDT', 'ETH/USDT'];
    if (!supportedSymbols.includes(symbol)) {
      return reply.status(400).send({
        success: false,
        message: `不支持的交易对，仅支持 ${supportedSymbols.join(', ')}`,
      });
    }

    // 验证数量
    if (amount <= 0) {
      return reply.status(400).send({
        success: false,
        message: '卖出数量必须大于 0',
      });
    }

    try {
      const result = await marketSell(exchange, { apiKey, secret }, symbol, amount);

      return {
        success: true,
        message: '市价卖出成功',
        order: result,
      };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '卖出失败',
      });
    }
  });
}

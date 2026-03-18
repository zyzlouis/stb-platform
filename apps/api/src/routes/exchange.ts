/**
 * 交易所 API 路由
 */
import { FastifyInstance } from 'fastify';
import { fetchBalance, marketBuy, marketSell, createStopLossOrder, cancelOrder } from '../services/exchange';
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
      passphrase?: string;
    };
  }>('/api/exchange/test-connection', async (request, reply) => {
    const { exchange, apiKey, secret, passphrase } = request.body;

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

    // OKX 必须提供 passphrase
    if (exchange === 'okx' && !passphrase) {
      return reply.status(400).send({
        success: false,
        message: 'OKX 需要提供 Passphrase',
      });
    }

    try {
      // 测试连接并获取余额
      const balance = await fetchBalance(exchange, { apiKey, secret, passphrase });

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

  /**
   * POST /api/exchange/stop-loss-order
   * 创建止损限价单
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      apiKey: string;
      secret: string;
      symbol: string;
      amount: number;
      stopPrice: number;
      limitPrice: number;
    };
  }>('/api/exchange/stop-loss-order', async (request, reply) => {
    const { exchange, apiKey, secret, symbol, amount, stopPrice, limitPrice } = request.body;

    // 验证参数
    if (
      !exchange ||
      !apiKey ||
      !secret ||
      !symbol ||
      amount === undefined ||
      stopPrice === undefined ||
      limitPrice === undefined
    ) {
      return reply.status(400).send({
        success: false,
        message: '缺少必要参数：exchange, apiKey, secret, symbol, amount, stopPrice, limitPrice',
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
        message: '数量必须大于 0',
      });
    }

    // 验证价格
    if (stopPrice <= 0 || limitPrice <= 0) {
      return reply.status(400).send({
        success: false,
        message: '止损价格和限价价格必须大于 0',
      });
    }

    // 验证价格逻辑：limitPrice 应该略低于 stopPrice
    if (limitPrice > stopPrice) {
      return reply.status(400).send({
        success: false,
        message: '限价价格应该低于或等于止损价格',
      });
    }

    try {
      const result = await createStopLossOrder(
        exchange,
        { apiKey, secret },
        symbol,
        amount,
        stopPrice,
        limitPrice
      );

      return {
        success: true,
        message: '止损单创建成功',
        order: result,
      };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '创建止损单失败',
      });
    }
  });

  /**
   * POST /api/exchange/cancel-order
   * 撤销订单
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      apiKey: string;
      secret: string;
      orderId: string;
      symbol: string;
    };
  }>('/api/exchange/cancel-order', async (request, reply) => {
    const { exchange, apiKey, secret, orderId, symbol } = request.body;

    // 验证参数
    if (!exchange || !apiKey || !secret || !orderId || !symbol) {
      return reply.status(400).send({
        success: false,
        message: '缺少必要参数：exchange, apiKey, secret, orderId, symbol',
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

    try {
      const result = await cancelOrder(exchange, { apiKey, secret }, orderId, symbol);

      return {
        success: true,
        message: '订单撤销成功',
        order: result,
      };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '撤销订单失败',
      });
    }
  });
}

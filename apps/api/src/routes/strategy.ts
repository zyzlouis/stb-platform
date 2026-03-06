/**
 * 策略 API 路由
 */
import { FastifyInstance } from 'fastify';
import { openPosition } from '../services/strategy';
import type { ExchangeName } from '../services/exchange';

export async function strategyRoutes(app: FastifyInstance) {
  /**
   * POST /api/strategy/open-position
   * 开仓流程：市价买入 + 挂止损单
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      apiKey: string;
      secret: string;
      symbol: string;
      amount: number;
    };
  }>('/api/strategy/open-position', async (request, reply) => {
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
        message: '开仓金额不能小于 10 USDT',
      });
    }

    try {
      const result = await openPosition({
        exchangeName: exchange,
        credentials: { apiKey, secret },
        symbol,
        amount,
      });

      if (result.success) {
        return {
          success: true,
          message: '开仓成功',
          data: result,
        };
      } else {
        return reply.status(500).send({
          success: false,
          message: result.error || '开仓失败',
          data: result,
        });
      }
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '开仓失败',
      });
    }
  });
}

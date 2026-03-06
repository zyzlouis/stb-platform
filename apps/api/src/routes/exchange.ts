/**
 * 交易所 API 路由
 */
import { FastifyInstance } from 'fastify';
import { fetchBalance } from '../services/exchange';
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
}

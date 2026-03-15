/**
 * 网格交易路由
 * 一键启动/停止网格交易
 */
import { FastifyInstance } from 'fastify';
import { startGrid, stopGrid, getGridStatus } from '../services/grid';
import type { ExchangeName } from '../services/exchange';

const DEMO_USER_ID = 'demo-user'; // 临时使用，实际应从 auth 获取

export async function gridRoutes(app: FastifyInstance) {
  /**
   * POST /api/grid/start
   * 启动网格交易
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      symbol: string;
      investment: number;
    };
  }>('/api/grid/start', async (request, reply) => {
    const { exchange, symbol, investment } = request.body;

    if (!exchange || !symbol || !investment) {
      return reply.status(400).send({
        success: false,
        message: '缺少必要参数：exchange, symbol, investment',
      });
    }

    if (investment < 100) {
      return reply.status(400).send({
        success: false,
        message: '投入金额不能少于 100 USDT',
      });
    }

    try {
      const result = await startGrid({
        userId: DEMO_USER_ID,
        exchange,
        symbol,
        investment,
      });

      return {
        success: true,
        message: '网格交易已启动',
        data: { id: result.id },
      };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '启动失败',
      });
    }
  });

  /**
   * POST /api/grid/stop
   * 停止网格交易
   */
  app.post('/api/grid/stop', async (_request, reply) => {
    try {
      const result = await stopGrid(DEMO_USER_ID);

      return {
        success: true,
        message: '网格交易已停止',
        data: { totalProfit: result.totalProfit },
      };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '停止失败',
      });
    }
  });

  /**
   * GET /api/grid/status
   * 获取网格状态
   */
  app.get('/api/grid/status', async (_request, reply) => {
    try {
      const status = await getGridStatus(DEMO_USER_ID);

      if (!status) {
        return {
          exists: false,
          message: '尚未启动网格交易',
        };
      }

      return {
        exists: true,
        data: status,
      };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '获取状态失败',
      });
    }
  });
}

/**
 * 网格交易路由
 * 一键启动/停止网格交易
 * 需要 JWT 认证
 */
import { FastifyInstance } from 'fastify';
import { startGrid, stopGrid, getGridStatus } from '../services/grid';
import type { ExchangeName } from '../services/exchange';

export async function gridRoutes(app: FastifyInstance) {
  // 认证中间件
  const authenticate = async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.status(401).send({
        success: false,
        message: '未授权，请先登录',
      });
    }
  };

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
  }>('/api/grid/start', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { exchange, symbol, investment } = request.body;
    const user = request.user as { userId: string; email: string };
    const userId = user.userId;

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
        userId,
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
  app.post('/api/grid/stop', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const user = request.user as { userId: string; email: string };
    const userId = user.userId;

    try {
      const result = await stopGrid(userId);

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
  app.get('/api/grid/status', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const user = request.user as { userId: string; email: string };
    const userId = user.userId;

    try {
      const status = await getGridStatus(userId);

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

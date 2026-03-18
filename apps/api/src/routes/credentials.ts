/**
 * API 凭证路由
 * 提供凭证的保存、读取、删除接口
 * 需要 JWT 认证
 */
import { FastifyInstance } from 'fastify';
import {
  getApiCredential,
  deleteApiCredential,
  upsertApiCredential,
} from '../services/apiCredential';
import type { ExchangeName } from '../services/exchange';

export async function credentialsRoutes(app: FastifyInstance) {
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
   * POST /api/credentials
   * 保存（新增或更新）API 凭证，加密存储
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      apiKey: string;
      secret: string;
      passphrase?: string;
    };
  }>('/api/credentials', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { exchange, apiKey, secret, passphrase } = request.body;
    const user = request.user as { userId: string; email: string };
    const userId = user.userId;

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
      await upsertApiCredential({ userId, exchange, apiKey, secretKey: secret, passphrase });
      return { success: true, message: '凭证已加密保存' };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '保存失败',
      });
    }
  });

  /**
   * GET /api/credentials/:exchange
   * 读取凭证（返回脱敏版本）
   */
  app.get<{
    Params: { exchange: ExchangeName };
  }>('/api/credentials/:exchange', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { exchange } = request.params;
    const user = request.user as { userId: string; email: string };
    const userId = user.userId;

    try {
      const credential = await getApiCredential(userId, exchange);

      if (!credential) {
        return { exists: false };
      }

      // 脱敏：显示首 4 位 + **** + 末 4 位
      const mask = (s: string) =>
        s.length > 8 ? `${s.slice(0, 4)}****${s.slice(-4)}` : '****';

      return {
        exists: true,
        apiKey: mask(credential.apiKey),
        secret: mask(credential.secretKey),
      };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '读取失败',
      });
    }
  });

  /**
   * DELETE /api/credentials/:exchange
   * 删除凭证
   */
  app.delete<{
    Params: { exchange: ExchangeName };
  }>('/api/credentials/:exchange', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { exchange } = request.params;
    const user = request.user as { userId: string; email: string };
    const userId = user.userId;

    try {
      const deleted = await deleteApiCredential(userId, exchange);
      if (!deleted) {
        return reply.status(404).send({ success: false, message: '凭证不存在' });
      }
      return { success: true, message: '凭证已删除' };
    } catch (error) {
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : '删除失败',
      });
    }
  });
}

/**
 * API 凭证路由
 * 提供凭证的保存、读取、删除接口
 * 需要 JWT 认证
 */
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  getApiCredential,
  deleteApiCredential,
  upsertApiCredential,
} from '../services/apiCredential';
import type { ExchangeName } from '../services/exchange';

// 用户信息类型
interface UserPayload {
  userId: string;
  email: string;
}

// 装饰 request 添加 user 属性
declare module 'fastify' {
  interface FastifyRequest {
    user?: UserPayload;
  }
}

// 认证中间件
async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    const decoded = await request.jwtVerify<UserPayload>();
    request.user = decoded;
  } catch (err) {
    return reply.status(401).send({
      success: false,
      message: '未授权，请先登录',
    });
  }
}

export async function credentialsRoutes(app: FastifyInstance) {
  // 注册 JWT 插件（如果尚未注册）
  try {
    await app.register(import('@fastify/jwt'), {
      secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    });
  } catch {
    // 已注册，忽略
  }

  /**
   * POST /api/credentials
   * 保存（新增或更新）API 凭证，加密存储
   */
  app.post<{
    Body: {
      exchange: ExchangeName;
      apiKey: string;
      secret: string;
    };
  }>('/api/credentials', {
    preHandler: authenticate,
  }, async (request, reply) => {
    const { exchange, apiKey, secret } = request.body;
    const userId = request.user!.userId;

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
      await upsertApiCredential({ userId, exchange, apiKey, secretKey: secret });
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
    const userId = request.user!.userId;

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
    const userId = request.user!.userId;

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

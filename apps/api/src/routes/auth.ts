/**
 * 认证路由
 * 注册、登录、登出
 */
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma';
import type { FastifyJWT } from '@fastify/jwt';

// 注册请求体
interface RegisterBody {
  email: string;
  password: string;
}

// 登录请求体
interface LoginBody {
  email: string;
  password: string;
}

// 用户信息（不包含密码）
interface UserInfo {
  id: string;
  email: string;
  createdAt: Date;
}

// 扩展 FastifyRequest 类型
declare module 'fastify' {
  interface FastifyRequest {
    user?: UserInfo;
  }
}

export async function authRoutes(app: FastifyInstance) {
  // 注册 JWT 插件
  await app.register(import('@fastify/jwt'), {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  });

  // 装饰 request 添加 user 属性
  app.decorateRequest('user', null);

  // 认证中间件
  const authenticate = async (request: FastifyRequest, _reply: FastifyReply) => {
    try {
      const decoded = request.jwtVerify<{ userId: string; email: string }>();
      if (decoded) {
        const user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: { id: true, email: true, createdAt: true },
        });
        if (user) {
          request.user = user as UserInfo;
        }
      }
    } catch (err) {
      // token 无效或过期，继续但不设置用户
    }
  };

  /**
   * POST /api/auth/register
   * 邮箱注册
   */
  app.post<{ Body: RegisterBody }>(
    '/api/auth/register',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 6 },
          },
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;

      // 检查邮箱是否已存在
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        return reply.status(400).send({
          success: false,
          message: '该邮箱已被注册',
        });
      }

      // 加密密码
      const hashedPassword = await bcrypt.hash(password, 10);

      // 创建用户
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
        },
        select: {
          id: true,
          email: true,
          createdAt: true,
        },
      });

      return {
        success: true,
        message: '注册成功',
        user: {
          id: user.id,
          email: user.email,
        },
      };
    }
  );

  /**
   * POST /api/auth/login
   * 邮箱登录
   */
  app.post<{ Body: LoginBody }>(
    '/api/auth/login',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' },
          },
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;

      // 查找用户
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        return reply.status(401).send({
          success: false,
          message: '邮箱或密码错误',
        });
      }

      // 验证密码
      const isValidPassword = await bcrypt.compare(password, user.password);

      if (!isValidPassword) {
        return reply.status(401).send({
          success: false,
          message: '邮箱或密码错误',
        });
      }

      // 生成 JWT
      const token = app.jwt.sign({
        userId: user.id,
        email: user.email,
      });

      return {
        success: true,
        message: '登录成功',
        token,
        user: {
          id: user.id,
          email: user.email,
        },
      };
    }
  );

  /**
   * POST /api/auth/logout
   * 登出（客户端清除 token 即可）
   */
  app.post('/api/auth/logout', async (_request, reply) => {
    return {
      success: true,
      message: '已退出登录',
    };
  });

  /**
   * GET /api/auth/me
   * 获取当前用户信息
   */
  app.get(
    '/api/auth/me',
    { preHandler: authenticate },
    async (request, reply) => {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: '未登录',
        });
      }

      return {
        success: true,
        user: request.user,
      };
    }
  );
}

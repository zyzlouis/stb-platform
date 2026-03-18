/**
 * 认证路由
 * 注册、登录、登出
 */
import { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma';

/**
 * 验证密码强度
 * 要求：至少8位，包含数字和字母
 */
function validatePasswordStrength(password: string): { valid: boolean; message: string } {
  if (password.length < 8) {
    return { valid: false, message: '密码至少需要 8 位' };
  }
  if (!/\d/.test(password)) {
    return { valid: false, message: '密码必须包含数字' };
  }
  if (!/[a-zA-Z]/.test(password)) {
    return { valid: false, message: '密码必须包含字母' };
  }
  return { valid: true, message: '' };
}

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

export async function authRoutes(app: FastifyInstance) {
  /**
   * POST /api/auth/register
   * 邮箱注册
   */
  app.post<{ Body: RegisterBody }>(
    '/api/auth/register',
    async (request, reply) => {
      const { email, password } = request.body;

      // 验证密码强度
      const passwordValidation = validatePasswordStrength(password);
      if (!passwordValidation.valid) {
        return reply.status(400).send({
          success: false,
          message: passwordValidation.message,
        });
      }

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
  app.post('/api/auth/logout', async (_request, _reply) => {
    return {
      success: true,
      message: '已退出登录',
    };
  });

  /**
   * GET /api/auth/me
   * 获取当前用户信息
   */
  app.get('/api/auth/me', async (request, reply) => {
    try {
      const user = request.user as { userId: string; email: string } | undefined;
      if (!user?.userId) {
        return reply.status(401).send({
          success: false,
          message: '未登录',
        });
      }

      const userData = await prisma.user.findUnique({
        where: { id: user.userId },
        select: { id: true, email: true, createdAt: true },
      });

      if (!userData) {
        return reply.status(404).send({
          success: false,
          message: '用户不存在',
        });
      }

      return {
        success: true,
        user: {
          id: userData.id,
          email: userData.email,
          createdAt: userData.createdAt,
        },
      };
    } catch (err) {
      return reply.status(401).send({
        success: false,
        message: '未登录',
      });
    }
  });
}

/**
 * 监护配置管理服务
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface GuardConfigData {
  enabled: boolean;
  stopLossPercentage: number;
  scanIntervalMinutes: number;
  enabledSymbols: string[];
}

export interface GuardConfig extends GuardConfigData {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 获取用户的监护配置
 */
export async function getGuardConfig(userId: string): Promise<GuardConfig | null> {
  const config = await prisma.guardConfig.findUnique({
    where: { userId },
  });

  if (!config) {
    return null;
  }

  return {
    id: config.id,
    userId: config.userId,
    enabled: config.enabled,
    stopLossPercentage: Number(config.stopLossPercentage),
    scanIntervalMinutes: config.scanIntervalMinutes,
    enabledSymbols: config.enabledSymbols,
    createdAt: config.createdAt,
    updatedAt: config.updatedAt,
  };
}

/**
 * 创建或更新用户的监护配置
 */
export async function upsertGuardConfig(
  userId: string,
  data: Partial<GuardConfigData>
): Promise<GuardConfig> {
  const config = await prisma.guardConfig.upsert({
    where: { userId },
    create: {
      userId,
      enabled: data.enabled ?? false,
      stopLossPercentage: data.stopLossPercentage ?? 0.02,
      scanIntervalMinutes: data.scanIntervalMinutes ?? 5,
      enabledSymbols: data.enabledSymbols ?? [],
    },
    update: {
      ...(data.enabled !== undefined && { enabled: data.enabled }),
      ...(data.stopLossPercentage !== undefined && { stopLossPercentage: data.stopLossPercentage }),
      ...(data.scanIntervalMinutes !== undefined && { scanIntervalMinutes: data.scanIntervalMinutes }),
      ...(data.enabledSymbols !== undefined && { enabledSymbols: data.enabledSymbols }),
    },
  });

  return {
    id: config.id,
    userId: config.userId,
    enabled: config.enabled,
    stopLossPercentage: Number(config.stopLossPercentage),
    scanIntervalMinutes: config.scanIntervalMinutes,
    enabledSymbols: config.enabledSymbols,
    createdAt: config.createdAt,
    updatedAt: config.updatedAt,
  };
}

/**
 * 删除用户的监护配置
 */
export async function deleteGuardConfig(userId: string): Promise<void> {
  await prisma.guardConfig.delete({
    where: { userId },
  });
}

/**
 * 获取默认配置
 */
export function getDefaultGuardConfig(): GuardConfigData {
  return {
    enabled: false,
    stopLossPercentage: 0.02, // 2%
    scanIntervalMinutes: 5,
    enabledSymbols: ['BTC/USDT:USDT', 'ETH/USDT:USDT'],
  };
}

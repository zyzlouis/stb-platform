/**
 * 监护定时扫描服务
 */
import { PrismaClient } from '@prisma/client';
import { ExchangeName, ExchangeCredentials } from './exchange';
import { scanPositions, createStopLossForUnprotectedPositions, StopLossResult } from './positionGuard';
import { getGuardConfig } from './guardConfig';
import { createGuardLog, createLogFromResults } from './guardLogger';
import { decrypt } from '../utils/crypto';

const prisma = new PrismaClient();

// 存储每个用户的定时器
const userTimers = new Map<string, NodeJS.Timeout>();

/**
 * 为单个用户执行一次扫描和挂单
 */
export async function executeGuardForUser(
  userId: string,
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials
): Promise<void> {
  try {
    // 1. 获取用户配置
    const config = await getGuardConfig(userId);
    
    if (!config || !config.enabled) {
      console.log(`[Guard] User ${userId} guard is disabled, skipping`);
      return;
    }

    console.log(`[Guard] Executing guard for user ${userId}`);

    // 2. 扫描持仓
    const scanResult = await scanPositions(exchangeName, credentials);

    console.log(`[Guard] Scan result: ${scanResult.totalPositions} total, ${scanResult.unprotectedPositions.length} unprotected`);

    // 3. 如果有无保护的持仓，自动挂止损单
    let stopLossResults: StopLossResult[] = [];
    if (scanResult.unprotectedPositions.length > 0) {
      // 过滤出配置中启用的币种
      const filteredPositions = config.enabledSymbols.length > 0
        ? scanResult.unprotectedPositions.filter(p => config.enabledSymbols.includes(p.symbol))
        : scanResult.unprotectedPositions;

      if (filteredPositions.length > 0) {
        console.log(`[Guard] Creating stop loss for ${filteredPositions.length} positions`);
        stopLossResults = await createStopLossForUnprotectedPositions(
          exchangeName,
          credentials,
          filteredPositions,
          config.stopLossPercentage
        );

        const successCount = stopLossResults.filter(r => r.success).length;
        console.log(`[Guard] Stop loss created: ${successCount}/${stopLossResults.length}`);
      } else {
        console.log(`[Guard] No positions match enabled symbols`);
      }
    }

    // 4. 记录日志
    const logData = createLogFromResults(userId, scanResult, stopLossResults);
    await createGuardLog(logData);

    console.log(`[Guard] Guard execution completed for user ${userId}`);
  } catch (error) {
    console.error(`[Guard] Error executing guard for user ${userId}:`, error);
  }
}

/**
 * 启动用户的定时扫描
 */
export function startGuardForUser(
  userId: string,
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials,
  intervalMinutes: number = 5
): void {
  // 如果已经有定时器，先停止
  stopGuardForUser(userId);

  console.log(`[Guard] Starting guard for user ${userId}, interval: ${intervalMinutes} minutes`);

  // 立即执行一次
  executeGuardForUser(userId, exchangeName, credentials);

  // 设置定时器
  const intervalMs = intervalMinutes * 60 * 1000;
  const timer = setInterval(() => {
    executeGuardForUser(userId, exchangeName, credentials);
  }, intervalMs);

  userTimers.set(userId, timer);
}

/**
 * 停止用户的定时扫描
 */
export function stopGuardForUser(userId: string): void {
  const timer = userTimers.get(userId);
  if (timer) {
    clearInterval(timer);
    userTimers.delete(userId);
    console.log(`[Guard] Stopped guard for user ${userId}`);
  }
}

/**
 * 停止所有定时扫描
 */
export function stopAllGuards(): void {
  console.log(`[Guard] Stopping all guards (${userTimers.size} active)`);
  userTimers.forEach((timer, userId) => {
    clearInterval(timer);
    console.log(`[Guard] Stopped guard for user ${userId}`);
  });
  userTimers.clear();
}

/**
 * 获取活跃的监护任务数量
 */
export function getActiveGuardCount(): number {
  return userTimers.size;
}

/**
 * 启动所有启用了监护的用户的定时扫描
 */
export async function startAllGuards(): Promise<void> {
  try {
    // 获取所有启用了监护的用户配置
    const configs = await prisma.guardConfig.findMany({
      where: { enabled: true },
      include: { user: { include: { apiCredentials: true } } },
    });

    console.log(`[Guard] Found ${configs.length} users with guard enabled`);

    for (const config of configs) {
      // 获取用户的 API 凭证
      const apiCred = config.user.apiCredentials[0]; // 假设用户只有一个交易所凭证
      if (!apiCred) {
        console.log(`[Guard] User ${config.userId} has no API credentials, skipping`);
        continue;
      }

      // 解密 API 凭证
      const credentials = {
        apiKey: decrypt(apiCred.apiKey),
        secret: decrypt(apiCred.secretKey),
      };

      startGuardForUser(
        config.userId,
        apiCred.exchange as ExchangeName,
        credentials,
        config.scanIntervalMinutes
      );
    }
  } catch (error) {
    console.error('[Guard] Error starting all guards:', error);
  }
}

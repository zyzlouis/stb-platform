/**
 * 监护日志服务
 */
import { PrismaClient } from '@prisma/client';
import { ScanResult } from './positionGuard';
import { StopLossResult } from './positionGuard';

const prisma = new PrismaClient();

export interface GuardLogData {
  userId: string;
  scanTime: Date;
  totalPositions: number;
  protectedPositions: number;
  unprotectedPositions: number;
  stopLossCreated: number;
  stopLossFailed: number;
  details: any;
}

/**
 * 创建监护日志
 */
export async function createGuardLog(data: GuardLogData): Promise<void> {
  await prisma.guardLog.create({
    data: {
      userId: data.userId,
      scanTime: data.scanTime,
      totalPositions: data.totalPositions,
      protectedPositions: data.protectedPositions,
      unprotectedPositions: data.unprotectedPositions,
      stopLossCreated: data.stopLossCreated,
      stopLossFailed: data.stopLossFailed,
      details: data.details,
    },
  });
}

/**
 * 获取用户的监护日志
 */
export async function getGuardLogs(
  userId: string,
  limit: number = 30
): Promise<GuardLogData[]> {
  const logs = await prisma.guardLog.findMany({
    where: { userId },
    orderBy: { scanTime: 'desc' },
    take: limit,
  });

  return logs.map(log => ({
    userId: log.userId,
    scanTime: log.scanTime,
    totalPositions: log.totalPositions,
    protectedPositions: log.protectedPositions,
    unprotectedPositions: log.unprotectedPositions,
    stopLossCreated: log.stopLossCreated,
    stopLossFailed: log.stopLossFailed,
    details: log.details,
  }));
}

/**
 * 从扫描结果和挂单结果创建日志
 */
export function createLogFromResults(
  userId: string,
  scanResult: ScanResult,
  stopLossResults: StopLossResult[]
): GuardLogData {
  const stopLossCreated = stopLossResults.filter(r => r.success).length;
  const stopLossFailed = stopLossResults.filter(r => !r.success).length;

  return {
    userId,
    scanTime: new Date(scanResult.scanTime),
    totalPositions: scanResult.totalPositions,
    protectedPositions: scanResult.protectedPositions,
    unprotectedPositions: scanResult.unprotectedPositions.length,
    stopLossCreated,
    stopLossFailed,
    details: {
      unprotectedPositions: scanResult.unprotectedPositions,
      stopLossResults,
    },
  };
}

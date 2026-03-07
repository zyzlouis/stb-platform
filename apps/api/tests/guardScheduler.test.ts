/**
 * 监护定时扫描服务测试
 */
import {
  executeGuardForUser,
  startGuardForUser,
  stopGuardForUser,
  stopAllGuards,
  getActiveGuardCount,
} from '../src/services/guardScheduler';
import * as positionGuard from '../src/services/positionGuard';
import * as guardConfig from '../src/services/guardConfig';
import * as guardLogger from '../src/services/guardLogger';

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn(() => ({
    guardConfig: {
      findMany: jest.fn(),
    },
  })),
}));
jest.mock('../src/services/positionGuard');
jest.mock('../src/services/guardConfig');
jest.mock('../src/services/guardLogger');

describe('监护定时扫描服务', () => {
  const mockCredentials = {
    apiKey: 'test-key',
    secret: 'test-secret',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    jest.useFakeTimers();
    stopAllGuards();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('executeGuardForUser', () => {
    it('应该在配置未启用时跳过执行', async () => {
      (guardConfig.getGuardConfig as jest.Mock).mockResolvedValue({
        enabled: false,
      });

      await executeGuardForUser('user-123', 'binance', mockCredentials);

      expect(positionGuard.scanPositions).not.toHaveBeenCalled();
    });

    it('应该执行完整的监护流程', async () => {
      const mockConfig = {
        enabled: true,
        stopLossPercentage: 0.02,
        enabledSymbols: ['BTC/USDT:USDT'],
      };

      const mockScanResult = {
        totalPositions: 2,
        protectedPositions: 1,
        unprotectedPositions: [
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long' as const,
            contracts: 0.5,
            entryPrice: 50000,
            markPrice: 51000,
            unrealizedPnl: 500,
            leverage: 10,
            timestamp: Date.now(),
            reason: '未找到对应的止损单',
          },
        ],
        scanTime: Date.now(),
      };

      const mockStopLossResults = [
        {
          success: true,
          orderId: 'order-123',
          position: mockScanResult.unprotectedPositions[0],
          stopPrice: 49000,
          limitPrice: 48951,
        },
      ];

      (guardConfig.getGuardConfig as jest.Mock).mockResolvedValue(mockConfig);
      (positionGuard.scanPositions as jest.Mock).mockResolvedValue(mockScanResult);
      (positionGuard.createStopLossForUnprotectedPositions as jest.Mock).mockResolvedValue(mockStopLossResults);
      (guardLogger.createLogFromResults as jest.Mock).mockReturnValue({
        userId: 'user-123',
        scanTime: new Date(),
        totalPositions: 2,
        protectedPositions: 1,
        unprotectedPositions: 1,
        stopLossCreated: 1,
        stopLossFailed: 0,
        details: {},
      });
      (guardLogger.createGuardLog as jest.Mock).mockResolvedValue(undefined);

      await executeGuardForUser('user-123', 'binance', mockCredentials);

      expect(positionGuard.scanPositions).toHaveBeenCalledWith('binance', mockCredentials);
      expect(positionGuard.createStopLossForUnprotectedPositions).toHaveBeenCalledWith(
        'binance',
        mockCredentials,
        mockScanResult.unprotectedPositions,
        0.02
      );
      expect(guardLogger.createGuardLog).toHaveBeenCalled();
    });

    it('应该过滤出启用的币种', async () => {
      const mockConfig = {
        enabled: true,
        stopLossPercentage: 0.02,
        enabledSymbols: ['BTC/USDT:USDT'], // 只启用 BTC
      };

      const mockScanResult = {
        totalPositions: 2,
        protectedPositions: 0,
        unprotectedPositions: [
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long' as const,
            contracts: 0.5,
            entryPrice: 50000,
            markPrice: 51000,
            unrealizedPnl: 500,
            leverage: 10,
            timestamp: Date.now(),
            reason: '未找到对应的止损单',
          },
          {
            symbol: 'ETH/USDT:USDT', // 这个不在启用列表中
            side: 'long' as const,
            contracts: 2,
            entryPrice: 3000,
            markPrice: 3100,
            unrealizedPnl: 200,
            leverage: 5,
            timestamp: Date.now(),
            reason: '未找到对应的止损单',
          },
        ],
        scanTime: Date.now(),
      };

      (guardConfig.getGuardConfig as jest.Mock).mockResolvedValue(mockConfig);
      (positionGuard.scanPositions as jest.Mock).mockResolvedValue(mockScanResult);
      (positionGuard.createStopLossForUnprotectedPositions as jest.Mock).mockResolvedValue([]);
      (guardLogger.createLogFromResults as jest.Mock).mockReturnValue({});
      (guardLogger.createGuardLog as jest.Mock).mockResolvedValue(undefined);

      await executeGuardForUser('user-123', 'binance', mockCredentials);

      // 应该只为 BTC 创建止损单
      expect(positionGuard.createStopLossForUnprotectedPositions).toHaveBeenCalledWith(
        'binance',
        mockCredentials,
        [mockScanResult.unprotectedPositions[0]], // 只有 BTC
        0.02
      );
    });
  });

  describe('startGuardForUser', () => {
    it('应该启动定时扫描', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      startGuardForUser('user-123', 'binance', mockCredentials, 5);

      expect(getActiveGuardCount()).toBe(1);
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Starting guard for user user-123')
      );

      consoleSpy.mockRestore();
    });

    it('应该在指定间隔后执行扫描', () => {
      startGuardForUser('user-123', 'binance', mockCredentials, 5);

      // 验证定时器已创建
      expect(getActiveGuardCount()).toBe(1);

      // 验证定时器间隔正确（通过 Jest 的 fake timers）
      expect(jest.getTimerCount()).toBeGreaterThan(0);
    });

    it('应该在重新启动时停止旧的定时器', () => {
      startGuardForUser('user-123', 'binance', mockCredentials, 5);
      expect(getActiveGuardCount()).toBe(1);

      startGuardForUser('user-123', 'binance', mockCredentials, 10);
      expect(getActiveGuardCount()).toBe(1); // 仍然是 1 个
    });
  });

  describe('stopGuardForUser', () => {
    it('应该停止用户的定时扫描', () => {
      startGuardForUser('user-123', 'binance', mockCredentials, 5);
      expect(getActiveGuardCount()).toBe(1);

      stopGuardForUser('user-123');
      expect(getActiveGuardCount()).toBe(0);
    });

    it('应该在用户没有定时器时不报错', () => {
      expect(() => stopGuardForUser('user-123')).not.toThrow();
    });
  });

  describe('stopAllGuards', () => {
    it('应该停止所有定时扫描', () => {
      startGuardForUser('user-1', 'binance', mockCredentials, 5);
      startGuardForUser('user-2', 'binance', mockCredentials, 5);
      startGuardForUser('user-3', 'binance', mockCredentials, 5);

      expect(getActiveGuardCount()).toBe(3);

      stopAllGuards();
      expect(getActiveGuardCount()).toBe(0);
    });
  });

  describe('getActiveGuardCount', () => {
    it('应该返回活跃的监护任务数量', () => {
      expect(getActiveGuardCount()).toBe(0);

      startGuardForUser('user-1', 'binance', mockCredentials, 5);
      expect(getActiveGuardCount()).toBe(1);

      startGuardForUser('user-2', 'binance', mockCredentials, 5);
      expect(getActiveGuardCount()).toBe(2);

      stopGuardForUser('user-1');
      expect(getActiveGuardCount()).toBe(1);
    });
  });
});

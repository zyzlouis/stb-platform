/**
 * 监护配置管理测试
 */
import {
  getGuardConfig,
  upsertGuardConfig,
  deleteGuardConfig,
  getDefaultGuardConfig,
} from '../src/services/guardConfig';

// Mock Prisma Client
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    guardConfig: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
    },
  };
  return {
    PrismaClient: jest.fn(() => mockPrisma),
  };
});

describe('监护配置管理', () => {
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();
    const { PrismaClient } = require('@prisma/client');
    mockPrisma = new PrismaClient();
  });

  describe('getGuardConfig', () => {
    it('应该返回用户的监护配置', async () => {
      const mockConfig = {
        id: 'config-123',
        userId: 'user-123',
        enabled: true,
        stopLossPercentage: 0.02,
        scanIntervalMinutes: 5,
        enabledSymbols: ['BTC/USDT:USDT', 'ETH/USDT:USDT'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.guardConfig.findUnique.mockResolvedValue(mockConfig);

      const config = await getGuardConfig('user-123');

      expect(config).not.toBeNull();
      expect(config?.userId).toBe('user-123');
      expect(config?.enabled).toBe(true);
      expect(config?.stopLossPercentage).toBe(0.02);
      expect(config?.scanIntervalMinutes).toBe(5);
      expect(config?.enabledSymbols).toEqual(['BTC/USDT:USDT', 'ETH/USDT:USDT']);
    });

    it('应该在配置不存在时返回 null', async () => {
      mockPrisma.guardConfig.findUnique.mockResolvedValue(null);

      const config = await getGuardConfig('user-123');

      expect(config).toBeNull();
    });
  });

  describe('upsertGuardConfig', () => {
    it('应该创建新的监护配置', async () => {
      const mockConfig = {
        id: 'config-123',
        userId: 'user-123',
        enabled: true,
        stopLossPercentage: 0.03,
        scanIntervalMinutes: 10,
        enabledSymbols: ['BTC/USDT:USDT'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.guardConfig.upsert.mockResolvedValue(mockConfig);

      const config = await upsertGuardConfig('user-123', {
        enabled: true,
        stopLossPercentage: 0.03,
        scanIntervalMinutes: 10,
        enabledSymbols: ['BTC/USDT:USDT'],
      });

      expect(config.userId).toBe('user-123');
      expect(config.enabled).toBe(true);
      expect(config.stopLossPercentage).toBe(0.03);
      expect(config.scanIntervalMinutes).toBe(10);
      expect(mockPrisma.guardConfig.upsert).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
        create: {
          userId: 'user-123',
          enabled: true,
          stopLossPercentage: 0.03,
          scanIntervalMinutes: 10,
          enabledSymbols: ['BTC/USDT:USDT'],
        },
        update: {
          enabled: true,
          stopLossPercentage: 0.03,
          scanIntervalMinutes: 10,
          enabledSymbols: ['BTC/USDT:USDT'],
        },
      });
    });

    it('应该更新现有的监护配置', async () => {
      const mockConfig = {
        id: 'config-123',
        userId: 'user-123',
        enabled: false,
        stopLossPercentage: 0.02,
        scanIntervalMinutes: 5,
        enabledSymbols: ['BTC/USDT:USDT', 'ETH/USDT:USDT'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.guardConfig.upsert.mockResolvedValue(mockConfig);

      const config = await upsertGuardConfig('user-123', {
        enabled: false,
      });

      expect(config.enabled).toBe(false);
      expect(mockPrisma.guardConfig.upsert).toHaveBeenCalled();
    });

    it('应该使用默认值创建配置', async () => {
      const mockConfig = {
        id: 'config-123',
        userId: 'user-123',
        enabled: false,
        stopLossPercentage: 0.02,
        scanIntervalMinutes: 5,
        enabledSymbols: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.guardConfig.upsert.mockResolvedValue(mockConfig);

      const config = await upsertGuardConfig('user-123', {});

      expect(config.enabled).toBe(false);
      expect(config.stopLossPercentage).toBe(0.02);
      expect(config.scanIntervalMinutes).toBe(5);
    });

    it('应该支持部分更新', async () => {
      const mockConfig = {
        id: 'config-123',
        userId: 'user-123',
        enabled: true,
        stopLossPercentage: 0.05,
        scanIntervalMinutes: 5,
        enabledSymbols: ['BTC/USDT:USDT'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.guardConfig.upsert.mockResolvedValue(mockConfig);

      const config = await upsertGuardConfig('user-123', {
        stopLossPercentage: 0.05,
      });

      expect(config.stopLossPercentage).toBe(0.05);
    });
  });

  describe('deleteGuardConfig', () => {
    it('应该删除用户的监护配置', async () => {
      mockPrisma.guardConfig.delete.mockResolvedValue({});

      await deleteGuardConfig('user-123');

      expect(mockPrisma.guardConfig.delete).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });
    });
  });

  describe('getDefaultGuardConfig', () => {
    it('应该返回默认配置', () => {
      const defaultConfig = getDefaultGuardConfig();

      expect(defaultConfig.enabled).toBe(false);
      expect(defaultConfig.stopLossPercentage).toBe(0.02);
      expect(defaultConfig.scanIntervalMinutes).toBe(5);
      expect(defaultConfig.enabledSymbols).toEqual(['BTC/USDT:USDT', 'ETH/USDT:USDT']);
    });
  });
});

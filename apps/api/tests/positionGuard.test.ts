/**
 * 持仓监护服务测试
 */
import {
  fetchPositions,
  fetchOpenOrders,
  scanPositions,
} from '../src/services/positionGuard';
import * as exchangeService from '../src/services/exchange';

// Mock exchange service
jest.mock('../src/services/exchange');

describe('持仓监护服务', () => {
  const mockCredentials = {
    apiKey: 'test-key',
    secret: 'test-secret',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('fetchPositions', () => {
    it('应该正确获取合约持仓', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long',
            contracts: 0.5,
            entryPrice: 50000,
            markPrice: 51000,
            unrealizedPnl: 500,
            leverage: 10,
            timestamp: Date.now(),
          },
          {
            symbol: 'ETH/USDT:USDT',
            side: 'short',
            contracts: -2,
            entryPrice: 3000,
            markPrice: 2950,
            unrealizedPnl: 100,
            leverage: 5,
            timestamp: Date.now(),
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const positions = await fetchPositions('binance', mockCredentials);

      expect(positions).toHaveLength(2);
      expect(positions[0].symbol).toBe('BTC/USDT:USDT');
      expect(positions[0].side).toBe('long');
      expect(positions[0].contracts).toBe(0.5);
      expect(positions[1].side).toBe('short');
      expect(positions[1].contracts).toBe(2); // 应该转为正数
      expect(mockExchange.close).toHaveBeenCalled();
    });

    it('应该过滤掉零持仓', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long',
            contracts: 0.5,
            entryPrice: 50000,
          },
          {
            symbol: 'ETH/USDT:USDT',
            side: 'long',
            contracts: 0, // 零持仓
            entryPrice: 3000,
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const positions = await fetchPositions('binance', mockCredentials);

      expect(positions).toHaveLength(1);
      expect(positions[0].symbol).toBe('BTC/USDT:USDT');
    });

    it('应该为 Binance 设置 future 模式', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      await fetchPositions('binance', mockCredentials);

      expect(mockExchange.options['defaultType']).toBe('future');
    });

    it('应该为 OKX 设置 swap 模式', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      await fetchPositions('okx', mockCredentials);

      expect(mockExchange.options['defaultType']).toBe('swap');
    });
  });

  describe('fetchOpenOrders', () => {
    it('应该正确获取挂单列表', async () => {
      const mockExchange = {
        options: {} as any,
        fetchOpenOrders: jest.fn().mockResolvedValue([
          {
            id: 'order-1',
            symbol: 'BTC/USDT:USDT',
            type: 'STOP_LOSS_LIMIT',
            side: 'sell',
            amount: 0.5,
            price: 49000,
            stopPrice: 49000,
            timestamp: Date.now(),
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const orders = await fetchOpenOrders('binance', mockCredentials);

      expect(orders).toHaveLength(1);
      expect(orders[0].id).toBe('order-1');
      expect(orders[0].type).toBe('STOP_LOSS_LIMIT');
      expect(orders[0].stopPrice).toBe(49000);
    });

    it('应该处理 stopPrice 在 info 中的情况', async () => {
      const mockExchange = {
        options: {} as any,
        fetchOpenOrders: jest.fn().mockResolvedValue([
          {
            id: 'order-1',
            symbol: 'BTC/USDT:USDT',
            type: 'stop_market',
            side: 'sell',
            amount: 0.5,
            info: {
              stopPrice: '49000',
            },
            timestamp: Date.now(),
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const orders = await fetchOpenOrders('binance', mockCredentials);

      expect(orders[0].stopPrice).toBe('49000');
    });
  });

  describe('scanPositions', () => {
    it('应该识别有止损保护的持仓', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long',
            contracts: 0.5,
            entryPrice: 50000,
            markPrice: 51000,
            unrealizedPnl: 500,
            leverage: 10,
          },
        ]),
        fetchOpenOrders: jest.fn().mockResolvedValue([
          {
            id: 'order-1',
            symbol: 'BTC/USDT:USDT',
            type: 'STOP_LOSS_LIMIT',
            side: 'sell',
            amount: 0.5,
            stopPrice: 49000,
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await scanPositions('binance', mockCredentials);

      expect(result.totalPositions).toBe(1);
      expect(result.protectedPositions).toBe(1);
      expect(result.unprotectedPositions).toHaveLength(0);
    });

    it('应该识别没有止损保护的持仓', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long',
            contracts: 0.5,
            entryPrice: 50000,
            markPrice: 51000,
            unrealizedPnl: 500,
            leverage: 10,
          },
        ]),
        fetchOpenOrders: jest.fn().mockResolvedValue([]), // 没有挂单
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await scanPositions('binance', mockCredentials);

      expect(result.totalPositions).toBe(1);
      expect(result.protectedPositions).toBe(0);
      expect(result.unprotectedPositions).toHaveLength(1);
      expect(result.unprotectedPositions[0].symbol).toBe('BTC/USDT:USDT');
      expect(result.unprotectedPositions[0].reason).toBe('未找到对应的止损单');
    });

    it('应该正确匹配多头持仓的卖出止损单', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long',
            contracts: 0.5,
            entryPrice: 50000,
          },
        ]),
        fetchOpenOrders: jest.fn().mockResolvedValue([
          {
            id: 'order-1',
            symbol: 'BTC/USDT:USDT',
            type: 'stop_market',
            side: 'sell', // 多头需要卖出止损
            amount: 0.5,
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await scanPositions('binance', mockCredentials);

      expect(result.protectedPositions).toBe(1);
      expect(result.unprotectedPositions).toHaveLength(0);
    });

    it('应该正确匹配空头持仓的买入止损单', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'ETH/USDT:USDT',
            side: 'short',
            contracts: -2,
            entryPrice: 3000,
          },
        ]),
        fetchOpenOrders: jest.fn().mockResolvedValue([
          {
            id: 'order-1',
            symbol: 'ETH/USDT:USDT',
            type: 'STOP_LOSS_LIMIT',
            side: 'buy', // 空头需要买入止损
            amount: 2,
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await scanPositions('binance', mockCredentials);

      expect(result.protectedPositions).toBe(1);
      expect(result.unprotectedPositions).toHaveLength(0);
    });

    it('应该忽略方向不匹配的止损单', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long',
            contracts: 0.5,
            entryPrice: 50000,
          },
        ]),
        fetchOpenOrders: jest.fn().mockResolvedValue([
          {
            id: 'order-1',
            symbol: 'BTC/USDT:USDT',
            type: 'stop_market',
            side: 'buy', // 多头持仓但是买入止损单，方向错误
            amount: 0.5,
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await scanPositions('binance', mockCredentials);

      expect(result.protectedPositions).toBe(0);
      expect(result.unprotectedPositions).toHaveLength(1);
    });

    it('应该忽略非止损类型的订单', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long',
            contracts: 0.5,
            entryPrice: 50000,
          },
        ]),
        fetchOpenOrders: jest.fn().mockResolvedValue([
          {
            id: 'order-1',
            symbol: 'BTC/USDT:USDT',
            type: 'limit', // 普通限价单，不是止损单
            side: 'sell',
            amount: 0.5,
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await scanPositions('binance', mockCredentials);

      expect(result.protectedPositions).toBe(0);
      expect(result.unprotectedPositions).toHaveLength(1);
    });

    it('应该处理多个持仓的混合情况', async () => {
      const mockExchange = {
        options: {} as any,
        fetchPositions: jest.fn().mockResolvedValue([
          {
            symbol: 'BTC/USDT:USDT',
            side: 'long',
            contracts: 0.5,
            entryPrice: 50000,
          },
          {
            symbol: 'ETH/USDT:USDT',
            side: 'short',
            contracts: -2,
            entryPrice: 3000,
          },
          {
            symbol: 'SOL/USDT:USDT',
            side: 'long',
            contracts: 10,
            entryPrice: 100,
          },
        ]),
        fetchOpenOrders: jest.fn().mockResolvedValue([
          {
            id: 'order-1',
            symbol: 'BTC/USDT:USDT',
            type: 'stop_market',
            side: 'sell',
            amount: 0.5,
          },
          // ETH 没有止损单
          // SOL 有止损单
          {
            id: 'order-2',
            symbol: 'SOL/USDT:USDT',
            type: 'STOP_LOSS_LIMIT',
            side: 'sell',
            amount: 10,
          },
        ]),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await scanPositions('binance', mockCredentials);

      expect(result.totalPositions).toBe(3);
      expect(result.protectedPositions).toBe(2);
      expect(result.unprotectedPositions).toHaveLength(1);
      expect(result.unprotectedPositions[0].symbol).toBe('ETH/USDT:USDT');
    });
  });

  describe('calculateStopLossPrice', () => {
    it('应该正确计算多头持仓的止损价', () => {
      const { calculateStopLossPrice } = require('../src/services/positionGuard');

      const position = {
        symbol: 'BTC/USDT:USDT',
        side: 'long' as const,
        contracts: 0.5,
        entryPrice: 50000,
        markPrice: 51000,
        unrealizedPnl: 500,
        leverage: 10,
        timestamp: Date.now(),
      };

      const { stopPrice, limitPrice } = calculateStopLossPrice(position, 0.02);

      expect(stopPrice).toBe(49000); // 50000 * (1 - 0.02)
      expect(limitPrice).toBe(48951); // 49000 * 0.999
    });

    it('应该正确计算空头持仓的止损价', () => {
      const { calculateStopLossPrice } = require('../src/services/positionGuard');

      const position = {
        symbol: 'ETH/USDT:USDT',
        side: 'short' as const,
        contracts: 2,
        entryPrice: 3000,
        markPrice: 2950,
        unrealizedPnl: 100,
        leverage: 5,
        timestamp: Date.now(),
      };

      const { stopPrice, limitPrice } = calculateStopLossPrice(position, 0.02);

      expect(stopPrice).toBe(3060); // 3000 * (1 + 0.02)
      expect(limitPrice).toBe(3056.94); // 3060 * 0.999
    });

    it('应该支持自定义止损百分比', () => {
      const { calculateStopLossPrice } = require('../src/services/positionGuard');

      const position = {
        symbol: 'BTC/USDT:USDT',
        side: 'long' as const,
        contracts: 0.5,
        entryPrice: 50000,
        markPrice: 51000,
        unrealizedPnl: 500,
        leverage: 10,
        timestamp: Date.now(),
      };

      const { stopPrice } = calculateStopLossPrice(position, 0.05); // 5% 止损

      expect(stopPrice).toBe(47500); // 50000 * (1 - 0.05)
    });
  });

  describe('createStopLossForPosition', () => {
    it('应该为多头持仓创建卖出止损单', async () => {
      const { createStopLossForPosition } = require('../src/services/positionGuard');

      const position = {
        symbol: 'BTC/USDT:USDT',
        side: 'long' as const,
        contracts: 0.5,
        entryPrice: 50000,
        markPrice: 51000,
        unrealizedPnl: 500,
        leverage: 10,
        timestamp: Date.now(),
      };

      const mockExchange = {
        options: {} as any,
        createOrder: jest.fn().mockResolvedValue({
          id: 'order-123',
          symbol: 'BTC/USDT:USDT',
          type: 'STOP_MARKET',
          side: 'sell',
          amount: 0.5,
        }),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await createStopLossForPosition('binance', mockCredentials, position, 0.02);

      expect(result.success).toBe(true);
      expect(result.orderId).toBe('order-123');
      expect(result.stopPrice).toBe(49000);
      expect(mockExchange.createOrder).toHaveBeenCalledWith(
        'BTC/USDT:USDT',
        'STOP_MARKET',
        'sell',
        0.5,
        undefined,
        { stopPrice: 49000 }
      );
    });

    it('应该为空头持仓创建买入止损单', async () => {
      const { createStopLossForPosition } = require('../src/services/positionGuard');

      const position = {
        symbol: 'ETH/USDT:USDT',
        side: 'short' as const,
        contracts: 2,
        entryPrice: 3000,
        markPrice: 2950,
        unrealizedPnl: 100,
        leverage: 5,
        timestamp: Date.now(),
      };

      const mockExchange = {
        options: {} as any,
        createOrder: jest.fn().mockResolvedValue({
          id: 'order-456',
          symbol: 'ETH/USDT:USDT',
          type: 'STOP_MARKET',
          side: 'buy',
          amount: 2,
        }),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await createStopLossForPosition('binance', mockCredentials, position, 0.02);

      expect(result.success).toBe(true);
      expect(result.orderId).toBe('order-456');
      expect(result.stopPrice).toBe(3060);
      expect(mockExchange.createOrder).toHaveBeenCalledWith(
        'ETH/USDT:USDT',
        'STOP_MARKET',
        'buy',
        2,
        undefined,
        { stopPrice: 3060 }
      );
    });

    it('应该处理挂单失败的情况', async () => {
      const { createStopLossForPosition } = require('../src/services/positionGuard');

      const position = {
        symbol: 'BTC/USDT:USDT',
        side: 'long' as const,
        contracts: 0.5,
        entryPrice: 50000,
        markPrice: 51000,
        unrealizedPnl: 500,
        leverage: 10,
        timestamp: Date.now(),
      };

      const mockExchange = {
        options: {} as any,
        createOrder: jest.fn().mockRejectedValue(new Error('Insufficient margin')),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const result = await createStopLossForPosition('binance', mockCredentials, position, 0.02);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Insufficient margin');
      expect(result.orderId).toBeUndefined();
    });
  });

  describe('createStopLossForUnprotectedPositions', () => {
    it('应该批量为多个持仓创建止损单', async () => {
      const { createStopLossForUnprotectedPositions } = require('../src/services/positionGuard');

      const unprotectedPositions = [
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
          symbol: 'ETH/USDT:USDT',
          side: 'short' as const,
          contracts: 2,
          entryPrice: 3000,
          markPrice: 2950,
          unrealizedPnl: 100,
          leverage: 5,
          timestamp: Date.now(),
          reason: '未找到对应的止损单',
        },
      ];

      const mockExchange = {
        options: {} as any,
        createOrder: jest.fn()
          .mockResolvedValueOnce({ id: 'order-1' })
          .mockResolvedValueOnce({ id: 'order-2' }),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const results = await createStopLossForUnprotectedPositions(
        'binance',
        mockCredentials,
        unprotectedPositions,
        0.02
      );

      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(true);
      expect(results[0].orderId).toBe('order-1');
      expect(results[1].success).toBe(true);
      expect(results[1].orderId).toBe('order-2');
      expect(mockExchange.createOrder).toHaveBeenCalledTimes(2);
    });

    it('应该处理部分成功的情况', async () => {
      const { createStopLossForUnprotectedPositions } = require('../src/services/positionGuard');

      const unprotectedPositions = [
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
          symbol: 'ETH/USDT:USDT',
          side: 'short' as const,
          contracts: 2,
          entryPrice: 3000,
          markPrice: 2950,
          unrealizedPnl: 100,
          leverage: 5,
          timestamp: Date.now(),
          reason: '未找到对应的止损单',
        },
      ];

      const mockExchange = {
        options: {} as any,
        createOrder: jest.fn()
          .mockResolvedValueOnce({ id: 'order-1' })
          .mockRejectedValueOnce(new Error('Failed')),
        has: { close: true },
        close: jest.fn(),
      };

      (exchangeService.createExchange as jest.Mock).mockReturnValue(mockExchange);

      const results = await createStopLossForUnprotectedPositions(
        'binance',
        mockCredentials,
        unprotectedPositions,
        0.02
      );

      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(false);
      expect(results[1].error).toBe('Failed');
    });
  });
});

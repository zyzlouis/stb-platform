/**
 * 策略执行日志集成测试
 * 验证 openPosition 函数与日志记录的集成
 */
import { openPosition } from '../src/services/strategy';
import { StrategyLogger, StrategyEventType } from '../src/services/strategyLogger';
import type { ExchangeCredentials } from '../src/services/exchange';

// 模拟交易所服务
jest.mock('../src/services/exchange', () => {
  const originalModule = jest.requireActual('../src/services/exchange');
  return {
    ...originalModule,
    marketBuy: jest.fn().mockResolvedValue({
      orderId: 'buy-order-123',
      symbol: 'BTC/USDT',
      amount: 0.001,
      cost: 50,
      price: 50000,
      timestamp: Date.now(),
    }),
    createStopLossOrder: jest.fn().mockResolvedValue({
      orderId: 'stop-loss-123',
      symbol: 'BTC/USDT',
      amount: 0.001,
      stopPrice: 49000,
      limitPrice: 48951,
      timestamp: Date.now(),
    }),
    marketSell: jest.fn().mockResolvedValue({
      orderId: 'sell-order-123',
      symbol: 'BTC/USDT',
      amount: 0.001,
      cost: 50,
      price: 50000,
      timestamp: Date.now(),
    }),
  };
});

describe('策略执行日志集成测试', () => {
  let logger: StrategyLogger;
  const mockCredentials: ExchangeCredentials = {
    apiKey: 'test-key',
    secret: 'test-secret',
  };

  beforeEach(() => {
    logger = new StrategyLogger();
    jest.clearAllMocks();
  });

  describe('成功开仓场景', () => {
    it('应该记录开仓买入和止损单挂单事件', async () => {
      const result = await openPosition({
        exchangeName: 'binance',
        credentials: mockCredentials,
        symbol: 'BTC/USDT',
        amount: 50,
        logger,
      });

      expect(result.success).toBe(true);

      // 验证日志记录
      const logs = logger.getLogs();
      expect(logs).toHaveLength(2);

      // 验证开仓买入事件
      const openLog = logs[0];
      expect(openLog.eventType).toBe(StrategyEventType.POSITION_OPENED);
      expect(openLog.symbol).toBe('BTC/USDT');
      expect(openLog.data.orderId).toBe('buy-order-123');
      expect(openLog.data.amount).toBe(0.001);
      expect(openLog.data.price).toBe(50000);
      expect(openLog.message).toContain('开仓买入成功');

      // 验证止损单挂单事件
      const stopLossLog = logs[1];
      expect(stopLossLog.eventType).toBe(StrategyEventType.STOP_LOSS_CREATED);
      expect(stopLossLog.symbol).toBe('BTC/USDT');
      expect(stopLossLog.data.orderId).toBe('stop-loss-123');
      expect(stopLossLog.data.stopPrice).toBe(49000);
      expect(stopLossLog.message).toContain('止损单挂单成功');
    });

    it('应该按类型查询日志', async () => {
      await openPosition({
        exchangeName: 'binance',
        credentials: mockCredentials,
        symbol: 'BTC/USDT',
        amount: 50,
        logger,
      });

      const openLogs = logger.getLogsByType(StrategyEventType.POSITION_OPENED);
      expect(openLogs).toHaveLength(1);
      expect(openLogs[0].data.orderId).toBe('buy-order-123');

      const stopLossLogs = logger.getLogsByType(StrategyEventType.STOP_LOSS_CREATED);
      expect(stopLossLogs).toHaveLength(1);
      expect(stopLossLogs[0].data.orderId).toBe('stop-loss-123');
    });

    it('应该按交易对查询日志', async () => {
      await openPosition({
        exchangeName: 'binance',
        credentials: mockCredentials,
        symbol: 'BTC/USDT',
        amount: 50,
        logger,
      });

      const btcLogs = logger.getLogsBySymbol('BTC/USDT');
      expect(btcLogs).toHaveLength(2);
      expect(btcLogs[0].eventType).toBe(StrategyEventType.POSITION_OPENED);
      expect(btcLogs[1].eventType).toBe(StrategyEventType.STOP_LOSS_CREATED);
    });
  });

  describe('风控回滚场景', () => {
    it('应该记录风控回滚成功事件', async () => {
      // 模拟止损单挂单失败
      const { createStopLossOrder, marketSell } = require('../src/services/exchange');
      createStopLossOrder.mockRejectedValueOnce(new Error('挂单失败'));

      const result = await openPosition({
        exchangeName: 'binance',
        credentials: mockCredentials,
        symbol: 'BTC/USDT',
        amount: 50,
        logger,
      });

      expect(result.success).toBe(false);
      expect(result.rollbackExecuted).toBe(true);
      expect(marketSell).toHaveBeenCalled();

      // 验证日志记录
      const logs = logger.getLogs();
      expect(logs).toHaveLength(2);

      // 验证开仓买入事件
      expect(logs[0].eventType).toBe(StrategyEventType.POSITION_OPENED);

      // 验证风控回滚事件
      const rollbackLog = logs[1];
      expect(rollbackLog.eventType).toBe(StrategyEventType.RISK_ROLLBACK);
      expect(rollbackLog.symbol).toBe('BTC/USDT');
      expect(rollbackLog.data.rollbackSuccess).toBe(true);
      expect(rollbackLog.data.reason).toContain('止损单挂单失败');
      expect(rollbackLog.message).toContain('风控回滚成功');
    });

    it('应该记录风控回滚失败事件', async () => {
      // 模拟止损单挂单失败和市价卖出失败
      const { createStopLossOrder, marketSell } = require('../src/services/exchange');
      createStopLossOrder.mockRejectedValueOnce(new Error('挂单失败'));
      marketSell.mockRejectedValueOnce(new Error('卖出失败'));

      const result = await openPosition({
        exchangeName: 'binance',
        credentials: mockCredentials,
        symbol: 'BTC/USDT',
        amount: 50,
        logger,
      });

      expect(result.success).toBe(false);
      expect(result.rollbackExecuted).toBe(false);

      // 验证日志记录
      const logs = logger.getLogs();
      expect(logs).toHaveLength(2);

      // 验证风控回滚失败事件
      const rollbackLog = logs[1];
      expect(rollbackLog.eventType).toBe(StrategyEventType.RISK_ROLLBACK);
      expect(rollbackLog.data.rollbackSuccess).toBe(false);
      expect(rollbackLog.data.reason).toContain('止损单挂单失败且回滚失败');
      expect(rollbackLog.message).toContain('风控回滚失败');
    });
  });

  describe('无日志记录器场景', () => {
    it('不传入 logger 时应该正常工作', async () => {
      const result = await openPosition({
        exchangeName: 'binance',
        credentials: mockCredentials,
        symbol: 'BTC/USDT',
        amount: 50,
        // 不传入 logger
      });

      expect(result.success).toBe(true);
      // 不应该抛出错误
    });
  });
});

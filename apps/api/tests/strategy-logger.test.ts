/**
 * 策略执行日志测试
 */
import {
  StrategyLogger,
  StrategyEventType,
} from '../src/services/strategyLogger';

describe('StrategyLogger', () => {
  let logger: StrategyLogger;

  beforeEach(() => {
    logger = new StrategyLogger();
  });

  describe('基础日志功能', () => {
    it('应该记录开仓买入事件', () => {
      logger.logPositionOpened({
        symbol: 'BTC/USDT',
        orderId: 'order-123',
        amount: 0.001,
        price: 50000,
        cost: 50,
      });

      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].eventType).toBe(StrategyEventType.POSITION_OPENED);
      expect(logs[0].symbol).toBe('BTC/USDT');
      expect(logs[0].data.orderId).toBe('order-123');
      expect(logs[0].message).toContain('开仓买入成功');
    });

    it('应该记录止损单挂单事件', () => {
      logger.logStopLossCreated({
        symbol: 'BTC/USDT',
        orderId: 'stop-123',
        amount: 0.001,
        stopPrice: 49000,
        limitPrice: 48951,
      });

      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].eventType).toBe(StrategyEventType.STOP_LOSS_CREATED);
      expect(logs[0].data.stopPrice).toBe(49000);
      expect(logs[0].message).toContain('止损单挂单成功');
    });

    it('应该记录风控回滚事件', () => {
      logger.logRiskRollback({
        symbol: 'BTC/USDT',
        amount: 0.001,
        reason: '止损单挂单失败',
        rollbackSuccess: true,
      });

      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].eventType).toBe(StrategyEventType.RISK_ROLLBACK);
      expect(logs[0].data.rollbackSuccess).toBe(true);
      expect(logs[0].message).toContain('风控回滚成功');
    });

    it('应该记录保本触发事件', () => {
      logger.logBreakEvenTriggered({
        symbol: 'BTC/USDT',
        entryPrice: 50000,
        currentPrice: 51000,
        newStopPrice: 50000,
        oldStopLossOrderId: 'old-123',
        newStopLossOrderId: 'new-123',
      });

      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].eventType).toBe(StrategyEventType.BREAK_EVEN_TRIGGERED);
      expect(logs[0].data.newStopPrice).toBe(50000);
      expect(logs[0].message).toContain('保本触发');
    });

    it('应该记录移动止盈触发事件', () => {
      logger.logTrailingStopTriggered({
        symbol: 'BTC/USDT',
        highestPrice: 52000,
        currentPrice: 52000,
        newStopPrice: 50960,
        oldStopLossOrderId: 'old-123',
        newStopLossOrderId: 'new-123',
      });

      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].eventType).toBe(StrategyEventType.TRAILING_STOP_TRIGGERED);
      expect(logs[0].data.highestPrice).toBe(52000);
      expect(logs[0].message).toContain('移动止盈触发');
    });

    it('应该记录平仓事件', () => {
      logger.logPositionClosed({
        symbol: 'BTC/USDT',
        orderId: 'close-123',
        amount: 0.001,
        price: 51000,
        reason: '止损触发',
      });

      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].eventType).toBe(StrategyEventType.POSITION_CLOSED);
      expect(logs[0].data.reason).toBe('止损触发');
      expect(logs[0].message).toContain('平仓成功');
    });
  });

  describe('日志查询功能', () => {
    beforeEach(() => {
      // 添加多条不同类型的日志
      logger.logPositionOpened({
        symbol: 'BTC/USDT',
        orderId: 'order-1',
        amount: 0.001,
        price: 50000,
        cost: 50,
      });
      logger.logStopLossCreated({
        symbol: 'BTC/USDT',
        orderId: 'stop-1',
        amount: 0.001,
        stopPrice: 49000,
        limitPrice: 48951,
      });
      logger.logPositionOpened({
        symbol: 'ETH/USDT',
        orderId: 'order-2',
        amount: 0.01,
        price: 3000,
        cost: 30,
      });
    });

    it('应该按类型查询日志', () => {
      const openLogs = logger.getLogsByType(StrategyEventType.POSITION_OPENED);
      expect(openLogs).toHaveLength(2);
      expect(openLogs.every((log) => log.eventType === StrategyEventType.POSITION_OPENED)).toBe(true);

      const stopLossLogs = logger.getLogsByType(StrategyEventType.STOP_LOSS_CREATED);
      expect(stopLossLogs).toHaveLength(1);
    });

    it('应该按交易对查询日志', () => {
      const btcLogs = logger.getLogsBySymbol('BTC/USDT');
      expect(btcLogs).toHaveLength(2);
      expect(btcLogs.every((log) => log.symbol === 'BTC/USDT')).toBe(true);

      const ethLogs = logger.getLogsBySymbol('ETH/USDT');
      expect(ethLogs).toHaveLength(1);
    });

    it('应该返回正确的日志数量', () => {
      expect(logger.getLogCount()).toBe(3);
    });

    it('应该能清空日志', () => {
      logger.clearLogs();
      expect(logger.getLogCount()).toBe(0);
      expect(logger.getLogs()).toHaveLength(0);
    });
  });

  describe('日志时间戳', () => {
    it('每条日志应该有时间戳', () => {
      const beforeTime = Date.now();
      logger.logPositionOpened({
        symbol: 'BTC/USDT',
        orderId: 'order-123',
        amount: 0.001,
        price: 50000,
        cost: 50,
      });
      const afterTime = Date.now();

      const logs = logger.getLogs();
      expect(logs[0].timestamp).toBeGreaterThanOrEqual(beforeTime);
      expect(logs[0].timestamp).toBeLessThanOrEqual(afterTime);
    });

    it('多条日志的时间戳应该递增', async () => {
      logger.logPositionOpened({
        symbol: 'BTC/USDT',
        orderId: 'order-1',
        amount: 0.001,
        price: 50000,
        cost: 50,
      });

      // 等待 1ms 确保时间戳不同
      await new Promise((resolve) => setTimeout(resolve, 1));

      logger.logStopLossCreated({
        symbol: 'BTC/USDT',
        orderId: 'stop-1',
        amount: 0.001,
        stopPrice: 49000,
        limitPrice: 48951,
      });

      const logs = logger.getLogs();
      expect(logs[1].timestamp).toBeGreaterThanOrEqual(logs[0].timestamp);
    });
  });
});

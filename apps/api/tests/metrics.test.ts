/**
 * 业务指标计算测试
 */
import {
  calculateGMV,
  calculateGMVByPeriod,
  calculateSavedCapital,
  calculateDailyGMV,
  calculateCumulativeGMV,
  generateMockTrades,
  type TradeRecord,
} from '../src/services/metrics';

describe('业务指标计算', () => {
  describe('GMV 计算', () => {
    it('应该正确计算总 GMV', () => {
      const trades: TradeRecord[] = [
        {
          id: '1',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 500,
          status: 'open',
          openedAt: Date.now(),
        },
        {
          id: '2',
          symbol: 'ETH/USDT',
          exchange: 'binance',
          entryPrice: 3000,
          amount: 0.5,
          cost: 1500,
          status: 'closed',
          openedAt: Date.now(),
        },
      ];

      const result = calculateGMV(trades);

      expect(result.totalGMV).toBe(2000);
      expect(result.tradeCount).toBe(2);
      expect(result.period).toBe('all-time');
    });

    it('空交易列表应该返回 0', () => {
      const result = calculateGMV([]);

      expect(result.totalGMV).toBe(0);
      expect(result.tradeCount).toBe(0);
    });

    it('应该正确计算指定时间范围的 GMV', () => {
      const now = Date.now();
      const oneDayAgo = now - 24 * 60 * 60 * 1000;
      const twoDaysAgo = now - 2 * 24 * 60 * 60 * 1000;

      const trades: TradeRecord[] = [
        {
          id: '1',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 500,
          status: 'open',
          openedAt: now,
        },
        {
          id: '2',
          symbol: 'ETH/USDT',
          exchange: 'binance',
          entryPrice: 3000,
          amount: 0.5,
          cost: 1500,
          status: 'open',
          openedAt: twoDaysAgo,
        },
      ];

      const result = calculateGMVByPeriod(trades, oneDayAgo, now + 1000);

      expect(result.totalGMV).toBe(500); // 只包含最近一天的交易
      expect(result.tradeCount).toBe(1);
    });
  });

  describe('挽回损失计算', () => {
    it('应该正确计算挽回金额', () => {
      const trades: TradeRecord[] = [
        {
          id: '1',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 500,
          status: 'rollback',
          openedAt: Date.now(),
        },
        {
          id: '2',
          symbol: 'ETH/USDT',
          exchange: 'binance',
          entryPrice: 3000,
          amount: 0.5,
          cost: 1000,
          status: 'rollback',
          openedAt: Date.now(),
        },
        {
          id: '3',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 500,
          status: 'closed',
          openedAt: Date.now(),
        },
      ];

      const result = calculateSavedCapital(trades);

      // 挽回金额 = (500 + 1000) × 2% = 30
      expect(result.totalSaved).toBe(30);
      expect(result.rollbackCount).toBe(2);
      // 成功率 = 2 / 3 × 100 = 66.67%
      expect(result.successRate).toBeCloseTo(66.67, 1);
    });

    it('没有回滚交易应该返回 0', () => {
      const trades: TradeRecord[] = [
        {
          id: '1',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 500,
          status: 'open',
          openedAt: Date.now(),
        },
      ];

      const result = calculateSavedCapital(trades);

      expect(result.totalSaved).toBe(0);
      expect(result.rollbackCount).toBe(0);
      expect(result.successRate).toBe(0);
    });

    it('空交易列表应该返回 0', () => {
      const result = calculateSavedCapital([]);

      expect(result.totalSaved).toBe(0);
      expect(result.rollbackCount).toBe(0);
      expect(result.successRate).toBe(0);
    });
  });

  describe('每日 GMV 计算', () => {
    it('应该按日期分组计算 GMV', () => {
      const now = Date.now();
      const today = new Date(now).toISOString().split('T')[0];
      const yesterday = new Date(now - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const trades: TradeRecord[] = [
        {
          id: '1',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 500,
          status: 'open',
          openedAt: now,
        },
        {
          id: '2',
          symbol: 'ETH/USDT',
          exchange: 'binance',
          entryPrice: 3000,
          amount: 0.5,
          cost: 1500,
          status: 'open',
          openedAt: now,
        },
        {
          id: '3',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 1000,
          status: 'open',
          openedAt: now - 24 * 60 * 60 * 1000,
        },
      ];

      const result = calculateDailyGMV(trades);

      expect(result).toHaveLength(2);
      expect(result[0].date).toBe(yesterday);
      expect(result[0].gmv).toBe(1000);
      expect(result[0].count).toBe(1);
      expect(result[1].date).toBe(today);
      expect(result[1].gmv).toBe(2000);
      expect(result[1].count).toBe(2);
    });

    it('应该按日期排序', () => {
      const now = Date.now();
      const trades: TradeRecord[] = [
        {
          id: '1',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 500,
          status: 'open',
          openedAt: now,
        },
        {
          id: '2',
          symbol: 'ETH/USDT',
          exchange: 'binance',
          entryPrice: 3000,
          amount: 0.5,
          cost: 1000,
          status: 'open',
          openedAt: now - 2 * 24 * 60 * 60 * 1000,
        },
      ];

      const result = calculateDailyGMV(trades);

      expect(result).toHaveLength(2);
      // 应该按日期升序排列
      expect(new Date(result[0].date).getTime()).toBeLessThan(
        new Date(result[1].date).getTime()
      );
    });
  });

  describe('累计 GMV 计算', () => {
    it('应该正确计算累计 GMV', () => {
      const now = Date.now();
      const trades: TradeRecord[] = [
        {
          id: '1',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 500,
          status: 'open',
          openedAt: now - 2 * 24 * 60 * 60 * 1000,
        },
        {
          id: '2',
          symbol: 'ETH/USDT',
          exchange: 'binance',
          entryPrice: 3000,
          amount: 0.5,
          cost: 1000,
          status: 'open',
          openedAt: now - 24 * 60 * 60 * 1000,
        },
        {
          id: '3',
          symbol: 'BTC/USDT',
          exchange: 'binance',
          entryPrice: 50000,
          amount: 0.01,
          cost: 1500,
          status: 'open',
          openedAt: now,
        },
      ];

      const result = calculateCumulativeGMV(trades);

      expect(result).toHaveLength(3);
      expect(result[0].cumulativeGMV).toBe(500);
      expect(result[1].cumulativeGMV).toBe(1500); // 500 + 1000
      expect(result[2].cumulativeGMV).toBe(3000); // 1500 + 1500
    });
  });

  describe('模拟数据生成', () => {
    it('应该生成指定数量的交易', () => {
      const trades = generateMockTrades(10);
      expect(trades).toHaveLength(10);
    });

    it('生成的交易应该有完整的字段', () => {
      const trades = generateMockTrades(5);

      trades.forEach((trade) => {
        expect(trade.id).toBeDefined();
        expect(trade.symbol).toBeDefined();
        expect(trade.exchange).toBeDefined();
        expect(trade.entryPrice).toBeGreaterThan(0);
        expect(trade.amount).toBeGreaterThan(0);
        expect(trade.cost).toBeGreaterThan(0);
        expect(trade.status).toMatch(/open|closed|rollback/);
        expect(trade.openedAt).toBeGreaterThan(0);
      });
    });

    it('生成的交易应该按时间排序', () => {
      const trades = generateMockTrades(10);

      for (let i = 1; i < trades.length; i++) {
        expect(trades[i].openedAt).toBeGreaterThanOrEqual(trades[i - 1].openedAt);
      }
    });
  });
});

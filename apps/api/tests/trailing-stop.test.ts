/**
 * 移动止盈逻辑测试
 */
import {
  shouldUpdateTrailingStop,
  calculateTrailingStopPrice,
  updateHighestPrice,
} from '../src/services/strategy';

describe('Trailing Stop Logic', () => {
  describe('shouldUpdateTrailingStop', () => {
    test('应该在价格创新高时返回 true', () => {
      const currentPrice = 52000;
      const highestPrice = 51000;

      expect(shouldUpdateTrailingStop(currentPrice, highestPrice)).toBe(true);
    });

    test('应该在价格未创新高时返回 false', () => {
      const currentPrice = 50000;
      const highestPrice = 51000;

      expect(shouldUpdateTrailingStop(currentPrice, highestPrice)).toBe(false);
    });

    test('应该在价格等于最高价时返回 false', () => {
      const currentPrice = 51000;
      const highestPrice = 51000;

      expect(shouldUpdateTrailingStop(currentPrice, highestPrice)).toBe(false);
    });
  });

  describe('calculateTrailingStopPrice', () => {
    test('应该正确计算移动止盈止损价', () => {
      const highestPrice = 52000;
      const trailingStopPrice = calculateTrailingStopPrice(highestPrice);

      expect(trailingStopPrice).toBe(50960); // 52000 × 0.98
    });

    test('应该在最高价为 50000 时计算正确', () => {
      const highestPrice = 50000;
      const trailingStopPrice = calculateTrailingStopPrice(highestPrice);

      expect(trailingStopPrice).toBe(49000); // 50000 × 0.98
    });

    test('应该在最高价为 100000 时计算正确', () => {
      const highestPrice = 100000;
      const trailingStopPrice = calculateTrailingStopPrice(highestPrice);

      expect(trailingStopPrice).toBe(98000); // 100000 × 0.98
    });
  });

  describe('updateHighestPrice', () => {
    test('应该在当前价格更高时更新最高价', () => {
      const currentPrice = 52000;
      const currentHighestPrice = 51000;

      const newHighestPrice = updateHighestPrice(currentPrice, currentHighestPrice);

      expect(newHighestPrice).toBe(52000);
    });

    test('应该在当前价格更低时保持最高价不变', () => {
      const currentPrice = 50000;
      const currentHighestPrice = 51000;

      const newHighestPrice = updateHighestPrice(currentPrice, currentHighestPrice);

      expect(newHighestPrice).toBe(51000);
    });

    test('应该在当前价格等于最高价时保持不变', () => {
      const currentPrice = 51000;
      const currentHighestPrice = 51000;

      const newHighestPrice = updateHighestPrice(currentPrice, currentHighestPrice);

      expect(newHighestPrice).toBe(51000);
    });
  });

  describe('完整移动止盈场景', () => {
    test('应该正确处理价格持续上涨的场景', () => {
      let highestPrice = 50000; // 入场价
      let stopPrice = 49000; // 初始止损价（入场价 × 0.98）

      // 价格上涨到 51000
      const price1 = 51000;
      if (shouldUpdateTrailingStop(price1, highestPrice)) {
        highestPrice = updateHighestPrice(price1, highestPrice);
        stopPrice = calculateTrailingStopPrice(highestPrice);
      }
      expect(highestPrice).toBe(51000);
      expect(stopPrice).toBe(49980); // 51000 × 0.98

      // 价格上涨到 52000
      const price2 = 52000;
      if (shouldUpdateTrailingStop(price2, highestPrice)) {
        highestPrice = updateHighestPrice(price2, highestPrice);
        stopPrice = calculateTrailingStopPrice(highestPrice);
      }
      expect(highestPrice).toBe(52000);
      expect(stopPrice).toBe(50960); // 52000 × 0.98

      // 价格回落到 51500（未创新高）
      const price3 = 51500;
      if (shouldUpdateTrailingStop(price3, highestPrice)) {
        highestPrice = updateHighestPrice(price3, highestPrice);
        stopPrice = calculateTrailingStopPrice(highestPrice);
      }
      expect(highestPrice).toBe(52000); // 保持不变
      expect(stopPrice).toBe(50960); // 保持不变
    });
  });
});

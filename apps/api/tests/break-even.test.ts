/**
 * 保本逻辑测试
 */
import { shouldBreakEven, calculateBreakEvenStopPrice } from '../src/services/strategy';

describe('Break Even Logic', () => {
  test('应该在价格上涨 2% 时触发保本', () => {
    const entryPrice = 50000;
    const currentPrice = 51000; // 上涨 2%

    expect(shouldBreakEven(entryPrice, currentPrice)).toBe(true);
  });

  test('应该在价格上涨超过 2% 时触发保本', () => {
    const entryPrice = 50000;
    const currentPrice = 52000; // 上涨 4%

    expect(shouldBreakEven(entryPrice, currentPrice)).toBe(true);
  });

  test('应该在价格上涨不足 2% 时不触发保本', () => {
    const entryPrice = 50000;
    const currentPrice = 50500; // 上涨 1%

    expect(shouldBreakEven(entryPrice, currentPrice)).toBe(false);
  });

  test('应该在价格下跌时不触发保本', () => {
    const entryPrice = 50000;
    const currentPrice = 49000; // 下跌 2%

    expect(shouldBreakEven(entryPrice, currentPrice)).toBe(false);
  });

  test('应该正确计算保本止损价', () => {
    const entryPrice = 50000;
    const breakEvenStopPrice = calculateBreakEvenStopPrice(entryPrice);

    expect(breakEvenStopPrice).toBe(50000); // 保本止损价 = 入场价
  });

  test('应该在价格刚好上涨 2% 时触发保本', () => {
    const entryPrice = 50000;
    const currentPrice = 51000; // 刚好上涨 2%

    expect(shouldBreakEven(entryPrice, currentPrice)).toBe(true);
  });

  test('应该在价格上涨 1.99% 时不触发保本', () => {
    const entryPrice = 50000;
    const currentPrice = 50995; // 上涨 1.99%

    expect(shouldBreakEven(entryPrice, currentPrice)).toBe(false);
  });
});

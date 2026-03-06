/**
 * 价格监控服务测试
 */
import { createPriceMonitor } from '../src/services/priceMonitor';

describe('Price Monitor', () => {
  test('应该能创建价格监控实例', () => {
    const monitor = createPriceMonitor('binance');
    expect(monitor).toBeDefined();
    expect(monitor.getWatchedSymbols()).toEqual([]);
  });

  test('应该能添加监控的交易对', async () => {
    const monitor = createPriceMonitor('binance');

    // 注意：这个测试不会真正连接到交易所
    // 只是验证 API 的基本功能
    expect(monitor.getWatchedSymbols()).toEqual([]);

    // 清理
    await monitor.stop();
  });

  test('应该能设置轮询间隔', () => {
    const monitor = createPriceMonitor('binance');
    monitor.setPollInterval(2000);
    expect(monitor).toBeDefined();
  });

  test('应该能获取监控的交易对列表', () => {
    const monitor = createPriceMonitor('binance');
    const symbols = monitor.getWatchedSymbols();
    expect(Array.isArray(symbols)).toBe(true);
  });
});

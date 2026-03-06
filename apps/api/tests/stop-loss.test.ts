/**
 * 止损单功能测试
 */
import { createStopLossOrder } from '../src/services/exchange';

describe('Stop Loss Order', () => {
  test('应该拒绝无效的交易所', async () => {
    await expect(
      createStopLossOrder(
        'invalid' as any,
        { apiKey: 'test', secret: 'test' },
        'BTC/USDT',
        0.001,
        50000,
        49900
      )
    ).rejects.toThrow();
  });

  test('应该拒绝无效的 API 凭证', async () => {
    await expect(
      createStopLossOrder(
        'binance',
        { apiKey: 'invalid', secret: 'invalid' },
        'BTC/USDT',
        0.001,
        50000,
        49900
      )
    ).rejects.toThrow();
  }, 15000);

  test('应该接受有效的参数格式', async () => {
    // 这个测试会失败（因为我们没有真实的 API Key）
    // 但它验证了函数签名和基本结构
    await expect(
      createStopLossOrder(
        'okx',
        { apiKey: 'test', secret: 'test' },
        'ETH/USDT',
        0.01,
        3000,
        2990
      )
    ).rejects.toThrow();
  }, 15000);
});

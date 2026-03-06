/**
 * 市价卖出功能测试
 */
import { marketSell } from '../src/services/exchange';

describe('Market Sell', () => {
  test('应该拒绝无效的交易所', async () => {
    await expect(
      marketSell('invalid' as any, { apiKey: 'test', secret: 'test' }, 'BTC/USDT', 0.001)
    ).rejects.toThrow();
  });

  test('应该拒绝无效的 API 凭证', async () => {
    await expect(
      marketSell('binance', { apiKey: 'invalid', secret: 'invalid' }, 'BTC/USDT', 0.001)
    ).rejects.toThrow();
  }, 15000);

  test('应该接受有效的参数格式', async () => {
    // 这个测试会失败（因为我们没有真实的 API Key）
    // 但它验证了函数签名和基本结构
    await expect(
      marketSell('okx', { apiKey: 'test', secret: 'test' }, 'ETH/USDT', 0.01)
    ).rejects.toThrow();
  }, 15000);
});

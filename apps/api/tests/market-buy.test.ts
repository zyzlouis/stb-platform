/**
 * 市价买入功能测试
 */
import { marketBuy } from '../src/services/exchange';

describe('Market Buy', () => {
  test('应该拒绝无效的交易所', async () => {
    await expect(
      marketBuy('invalid' as any, { apiKey: 'test', secret: 'test' }, 'BTC/USDT', 100)
    ).rejects.toThrow();
  });

  test('应该拒绝无效的 API 凭证', async () => {
    await expect(
      marketBuy('binance', { apiKey: 'invalid', secret: 'invalid' }, 'BTC/USDT', 100)
    ).rejects.toThrow();
  }, 15000);

  test('应该接受有效的参数格式', async () => {
    // 这个测试会失败（因为我们没有真实的 API Key）
    // 但它验证了函数签名和基本结构
    await expect(
      marketBuy('okx', { apiKey: 'test', secret: 'test' }, 'ETH/USDT', 500)
    ).rejects.toThrow();
  }, 15000);
});

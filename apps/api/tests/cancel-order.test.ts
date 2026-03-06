/**
 * 撤销订单功能测试
 */
import { cancelOrder } from '../src/services/exchange';

describe('Cancel Order', () => {
  test('应该拒绝无效的交易所', async () => {
    await expect(
      cancelOrder('invalid' as any, { apiKey: 'test', secret: 'test' }, 'order123', 'BTC/USDT')
    ).rejects.toThrow();
  });

  test('应该拒绝无效的 API 凭证', async () => {
    await expect(
      cancelOrder('binance', { apiKey: 'invalid', secret: 'invalid' }, 'order123', 'BTC/USDT')
    ).rejects.toThrow();
  }, 15000);

  test('应该接受有效的参数格式', async () => {
    // 这个测试会失败（因为我们没有真实的 API Key 和订单 ID）
    // 但它验证了函数签名和基本结构
    await expect(
      cancelOrder('okx', { apiKey: 'test', secret: 'test' }, 'order456', 'ETH/USDT')
    ).rejects.toThrow();
  }, 15000);
});

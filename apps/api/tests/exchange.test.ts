/**
 * 交易所服务测试
 */
import { createExchange, testConnection } from '../src/services/exchange';

describe('Exchange Service', () => {
  test('应该能够创建 Binance 实例', () => {
    const exchange = createExchange('binance', {
      apiKey: 'test-api-key',
      secret: 'test-secret',
    });

    expect(exchange).toBeDefined();
    expect(exchange.id).toBe('binance');
  });

  test('应该能够创建 OKX 实例', () => {
    const exchange = createExchange('okx', {
      apiKey: 'test-api-key',
      secret: 'test-secret',
    });

    expect(exchange).toBeDefined();
    expect(exchange.id).toBe('okx');
  });

  test('不支持的交易所应该抛出错误', () => {
    expect(() => {
      createExchange('invalid' as any, {
        apiKey: 'test-api-key',
        secret: 'test-secret',
      });
    }).toThrow('Unsupported exchange');
  });

  test('无效的 API 凭证应该返回失败', async () => {
    const result = await testConnection('binance', {
      apiKey: 'invalid-key',
      secret: 'invalid-secret',
    });

    expect(result.success).toBe(false);
    expect(result.message).toBeTruthy();
  }, 30000); // 30秒超时，因为需要网络请求
});

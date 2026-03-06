/**
 * 交易所服务
 * 封装 CCXT 库，提供统一的交易所接口
 */
import ccxt, { Exchange } from 'ccxt';

export type ExchangeName = 'binance' | 'okx';

export interface ExchangeCredentials {
  apiKey: string;
  secret: string;
}

export interface Balance {
  free: number;
  used: number;
  total: number;
}

export interface Balances {
  [currency: string]: Balance;
}

/**
 * 创建交易所实例
 */
export function createExchange(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials
): Exchange {
  const ExchangeClass = ccxt[exchangeName];

  if (!ExchangeClass) {
    throw new Error(`Unsupported exchange: ${exchangeName}`);
  }

  return new ExchangeClass({
    apiKey: credentials.apiKey,
    secret: credentials.secret,
    enableRateLimit: true,
  });
}

/**
 * 获取账户余额
 */
export async function fetchBalance(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials
): Promise<Balances> {
  const exchange = createExchange(exchangeName, credentials);

  try {
    const balance = await exchange.fetchBalance();

    // 只返回有余额的币种
    const result: Balances = {};

    for (const [currency, data] of Object.entries(balance)) {
      if (currency === 'info' || currency === 'free' || currency === 'used' || currency === 'total') {
        continue;
      }

      const balanceData = data as any;
      if (balanceData.total && balanceData.total > 0) {
        result[currency] = {
          free: balanceData.free || 0,
          used: balanceData.used || 0,
          total: balanceData.total || 0,
        };
      }
    }

    return result;
  } finally {
    // 关闭连接
    if (exchange.has['close']) {
      await exchange.close();
    }
  }
}

/**
 * 测试 API 连接
 */
export async function testConnection(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials
): Promise<{ success: boolean; message: string }> {
  try {
    const balance = await fetchBalance(exchangeName, credentials);

    return {
      success: true,
      message: `连接成功，账户有 ${Object.keys(balance).length} 种资产`,
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : '连接失败',
    };
  }
}

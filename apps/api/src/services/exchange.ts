/**
 * 交易所服务
 * 封装 CCXT 库，提供统一的交易所接口
 */
import ccxt, { Exchange } from 'ccxt';

export type ExchangeName = 'binance' | 'okx';

export interface ExchangeCredentials {
  apiKey: string;
  secret: string;
  passphrase?: string;
}

export interface Balance {
  free: number;
  used: number;
  total: number;
}

export interface Balances {
  [currency: string]: Balance;
}

export interface MarketBuyResult {
  orderId: string;
  symbol: string;
  amount: number;
  cost: number;
  price: number;
  timestamp: number;
}

export interface MarketSellResult {
  orderId: string;
  symbol: string;
  amount: number;
  cost: number;
  price: number;
  timestamp: number;
}

export interface StopLossOrderResult {
  orderId: string;
  symbol: string;
  amount: number;
  stopPrice: number;
  limitPrice: number;
  timestamp: number;
}

export interface CancelOrderResult {
  orderId: string;
  symbol: string;
  status: string;
  timestamp: number;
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

  // 确保代理环境变量被 Node.js 使用
  const httpProxy = process.env.HTTP_PROXY || process.env.http_proxy;
  const httpsProxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (httpProxy || httpsProxy) {
    process.env.HTTP_PROXY = httpProxy || '';
    process.env.HTTPS_PROXY = httpsProxy || httpProxy || '';
    console.log('[Exchange] Proxy configured:', { HTTP_PROXY: process.env.HTTP_PROXY, HTTPS_PROXY: process.env.HTTPS_PROXY });
  }

  const options: Record<string, unknown> = {
    apiKey: credentials.apiKey,
    secret: credentials.secret,
    enableRateLimit: true,
    timeout: 30000,
  };

  // OKX 需要 passphrase
  if (exchangeName === 'okx' && credentials.passphrase) {
    options.password = credentials.passphrase;
  }

  return new ExchangeClass(options);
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

/**
 * 市价买入
 * @param exchangeName 交易所名称
 * @param credentials API 凭证
 * @param symbol 交易对（如 BTC/USDT）
 * @param amount 买入金额（USDT）
 */
export async function marketBuy(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials,
  symbol: string,
  amount: number
): Promise<MarketBuyResult> {
  const exchange = createExchange(exchangeName, credentials);

  try {
    // 使用 createMarketBuyOrder，CCXT 会自动处理金额转换
    const order = await exchange.createMarketBuyOrder(symbol, amount);

    return {
      orderId: order.id,
      symbol: order.symbol,
      amount: order.amount || 0,
      cost: order.cost || 0,
      price: order.average || order.price || 0,
      timestamp: order.timestamp || Date.now(),
    };
  } finally {
    // 关闭连接
    if (exchange.has['close']) {
      await exchange.close();
    }
  }
}

/**
 * 市价卖出
 * @param exchangeName 交易所名称
 * @param credentials API 凭证
 * @param symbol 交易对（如 BTC/USDT）
 * @param amount 卖出数量（币的数量，如 0.01 BTC）
 */
export async function marketSell(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials,
  symbol: string,
  amount: number
): Promise<MarketSellResult> {
  const exchange = createExchange(exchangeName, credentials);

  try {
    // 使用 createMarketSellOrder
    const order = await exchange.createMarketSellOrder(symbol, amount);

    return {
      orderId: order.id,
      symbol: order.symbol,
      amount: order.amount || 0,
      cost: order.cost || 0,
      price: order.average || order.price || 0,
      timestamp: order.timestamp || Date.now(),
    };
  } finally {
    // 关闭连接
    if (exchange.has['close']) {
      await exchange.close();
    }
  }
}

/**
 * 创建止损限价单
 * @param exchangeName 交易所名称
 * @param credentials API 凭证
 * @param symbol 交易对（如 BTC/USDT）
 * @param amount 数量（币的数量，如 0.01 BTC）
 * @param stopPrice 触发价格
 * @param limitPrice 限价价格（触发后的卖出价格）
 */
export async function createStopLossOrder(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials,
  symbol: string,
  amount: number,
  stopPrice: number,
  limitPrice: number
): Promise<StopLossOrderResult> {
  const exchange = createExchange(exchangeName, credentials);

  try {
    let order;

    if (exchangeName === 'binance') {
      // Binance 使用 STOP_LOSS_LIMIT 订单类型
      order = await exchange.createOrder(
        symbol,
        'STOP_LOSS_LIMIT',
        'sell',
        amount,
        limitPrice,
        {
          stopPrice: stopPrice,
        }
      );
    } else if (exchangeName === 'okx') {
      // OKX 使用条件单
      order = await exchange.createOrder(
        symbol,
        'limit',
        'sell',
        amount,
        limitPrice,
        {
          stopLossPrice: stopPrice,
        }
      );
    } else {
      throw new Error(`Unsupported exchange: ${exchangeName}`);
    }

    return {
      orderId: order.id,
      symbol: order.symbol,
      amount: order.amount || amount,
      stopPrice: stopPrice,
      limitPrice: limitPrice,
      timestamp: order.timestamp || Date.now(),
    };
  } finally {
    // 关闭连接
    if (exchange.has['close']) {
      await exchange.close();
    }
  }
}

/**
 * 撤销订单
 * @param exchangeName 交易所名称
 * @param credentials API 凭证
 * @param orderId 订单 ID
 * @param symbol 交易对（如 BTC/USDT）
 */
export async function cancelOrder(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials,
  orderId: string,
  symbol: string
): Promise<CancelOrderResult> {
  const exchange = createExchange(exchangeName, credentials);

  try {
    const result = await exchange.cancelOrder(orderId, symbol);

    return {
      orderId: result.id || orderId,
      symbol: result.symbol || symbol,
      status: result.status || 'canceled',
      timestamp: result.timestamp || Date.now(),
    };
  } finally {
    // 关闭连接
    if (exchange.has['close']) {
      await exchange.close();
    }
  }
}

/**
 * 持仓监护服务
 * 扫描用户合约持仓，识别没有止损保护的持仓
 */
import { ExchangeName, ExchangeCredentials, createExchange } from './exchange';

/**
 * 止损单结果
 */
export interface StopLossResult {
  success: boolean;
  orderId?: string;
  error?: string;
  position: Position;
  stopPrice: number;
  limitPrice: number;
}

/**
 * 合约持仓信息
 */
export interface Position {
  symbol: string;           // 交易对，如 BTC/USDT:USDT
  side: 'long' | 'short';   // 多头或空头
  contracts: number;        // 合约数量
  entryPrice: number;       // 开仓均价
  markPrice: number;        // 标记价格
  unrealizedPnl: number;    // 未实现盈亏
  leverage: number;         // 杠杆倍数
  timestamp: number;        // 时间戳
}

/**
 * 挂单信息
 */
export interface OpenOrder {
  id: string;               // 订单 ID
  symbol: string;           // 交易对
  type: string;             // 订单类型（limit, stop_loss_limit, stop_market 等）
  side: 'buy' | 'sell';     // 买入或卖出
  amount: number;           // 数量
  price?: number;           // 价格
  stopPrice?: number;       // 止损触发价
  timestamp: number;        // 时间戳
}

/**
 * 无保护的持仓
 */
export interface UnprotectedPosition extends Position {
  reason: string;           // 无保护的原因
}

/**
 * 扫描结果
 */
export interface ScanResult {
  totalPositions: number;           // 总持仓数
  protectedPositions: number;       // 有保护的持仓数
  unprotectedPositions: UnprotectedPosition[];  // 无保护的持仓列表
  scanTime: number;                 // 扫描时间
}

/**
 * 获取合约持仓
 */
export async function fetchPositions(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials
): Promise<Position[]> {
  const exchange = createExchange(exchangeName, credentials);

  try {
    // 设置为合约模式
    if (exchangeName === 'binance') {
      exchange.options['defaultType'] = 'future';
    } else if (exchangeName === 'okx') {
      exchange.options['defaultType'] = 'swap';
    }

    const positions = await exchange.fetchPositions();
    
    // 过滤出有持仓的合约（contracts > 0）
    const activePositions = positions.filter((pos: any) => {
      const contracts = Math.abs(pos.contracts || 0);
      return contracts > 0;
    });

    return activePositions.map((pos: any) => ({
      symbol: pos.symbol,
      side: pos.side === 'long' ? 'long' : 'short',
      contracts: Math.abs(pos.contracts || 0),
      entryPrice: pos.entryPrice || 0,
      markPrice: pos.markPrice || 0,
      unrealizedPnl: pos.unrealizedPnl || 0,
      leverage: pos.leverage || 1,
      timestamp: pos.timestamp || Date.now(),
    }));
  } finally {
    if (exchange.has['close']) {
      await exchange.close();
    }
  }
}

/**
 * 获取挂单列表
 */
export async function fetchOpenOrders(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials,
  symbol?: string
): Promise<OpenOrder[]> {
  const exchange = createExchange(exchangeName, credentials);

  try {
    // 设置为合约模式
    if (exchangeName === 'binance') {
      exchange.options['defaultType'] = 'future';
    } else if (exchangeName === 'okx') {
      exchange.options['defaultType'] = 'swap';
    }

    const orders = await exchange.fetchOpenOrders(symbol);

    return orders.map((order: any) => ({
      id: order.id,
      symbol: order.symbol,
      type: order.type,
      side: order.side,
      amount: order.amount || 0,
      price: order.price,
      stopPrice: order.stopPrice || order.info?.stopPrice,
      timestamp: order.timestamp || Date.now(),
    }));
  } finally {
    if (exchange.has['close']) {
      await exchange.close();
    }
  }
}

/**
 * 检查持仓是否有止损保护
 */
function hasStopLossProtection(
  position: Position,
  orders: OpenOrder[]
): boolean {
  // 查找该持仓对应的止损单
  const stopLossOrders = orders.filter(order => {
    // 1. 交易对匹配
    if (order.symbol !== position.symbol) {
      return false;
    }

    // 2. 订单类型是止损相关
    const isStopLossType = 
      order.type.toLowerCase().includes('stop') ||
      order.type.toLowerCase().includes('stop_loss') ||
      order.type.toLowerCase().includes('stop_market');

    if (!isStopLossType) {
      return false;
    }

    // 3. 方向匹配（多头持仓需要卖出止损单，空头持仓需要买入止损单）
    if (position.side === 'long' && order.side !== 'sell') {
      return false;
    }
    if (position.side === 'short' && order.side !== 'buy') {
      return false;
    }

    return true;
  });

  return stopLossOrders.length > 0;
}

/**
 * 扫描持仓，识别没有止损保护的持仓
 */
export async function scanPositions(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials
): Promise<ScanResult> {
  const scanTime = Date.now();

  // 1. 获取所有持仓
  const positions = await fetchPositions(exchangeName, credentials);

  // 2. 获取所有挂单
  const orders = await fetchOpenOrders(exchangeName, credentials);

  // 3. 检查每个持仓是否有止损保护
  const unprotectedPositions: UnprotectedPosition[] = [];
  let protectedCount = 0;

  for (const position of positions) {
    const hasProtection = hasStopLossProtection(position, orders);

    if (hasProtection) {
      protectedCount++;
    } else {
      unprotectedPositions.push({
        ...position,
        reason: '未找到对应的止损单',
      });
    }
  }

  return {
    totalPositions: positions.length,
    protectedPositions: protectedCount,
    unprotectedPositions,
    scanTime,
  };
}

/**
 * 计算止损价格
 * @param position 持仓信息
 * @param stopLossPercentage 止损百分比（默认 2%）
 */
export function calculateStopLossPrice(
  position: Position,
  stopLossPercentage: number = 0.02
): { stopPrice: number; limitPrice: number } {
  const { entryPrice, side } = position;

  let stopPrice: number;

  if (side === 'long') {
    // 多头：止损价 = 开仓价 × (1 - 止损百分比)
    stopPrice = entryPrice * (1 - stopLossPercentage);
  } else {
    // 空头：止损价 = 开仓价 × (1 + 止损百分比)
    stopPrice = entryPrice * (1 + stopLossPercentage);
  }

  // 限价价格略低于止损价（确保成交）
  const limitPrice = stopPrice * 0.999;

  return { stopPrice, limitPrice };
}

/**
 * 为单个持仓创建止损单
 */
export async function createStopLossForPosition(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials,
  position: Position,
  stopLossPercentage: number = 0.02
): Promise<StopLossResult> {
  const exchange = createExchange(exchangeName, credentials);

  try {
    // 设置为合约模式
    if (exchangeName === 'binance') {
      exchange.options['defaultType'] = 'future';
    } else if (exchangeName === 'okx') {
      exchange.options['defaultType'] = 'swap';
    }

    // 计算止损价
    const { stopPrice, limitPrice } = calculateStopLossPrice(position, stopLossPercentage);

    // 确定订单方向（多头需要卖出止损，空头需要买入止损）
    const side = position.side === 'long' ? 'sell' : 'buy';

    // 创建止损单
    let order;
    if (exchangeName === 'binance') {
      order = await exchange.createOrder(
        position.symbol,
        'STOP_MARKET', // 使用市价止损单，更容易成交
        side,
        position.contracts,
        undefined,
        {
          stopPrice: stopPrice,
        }
      );
    } else if (exchangeName === 'okx') {
      order = await exchange.createOrder(
        position.symbol,
        'market',
        side,
        position.contracts,
        undefined,
        {
          stopLossPrice: stopPrice,
        }
      );
    } else {
      throw new Error(`Unsupported exchange: ${exchangeName}`);
    }

    return {
      success: true,
      orderId: order.id,
      position,
      stopPrice,
      limitPrice,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      position,
      stopPrice: 0,
      limitPrice: 0,
    };
  } finally {
    if (exchange.has['close']) {
      await exchange.close();
    }
  }
}

/**
 * 批量为无保护持仓创建止损单
 */
export async function createStopLossForUnprotectedPositions(
  exchangeName: ExchangeName,
  credentials: ExchangeCredentials,
  unprotectedPositions: UnprotectedPosition[],
  stopLossPercentage: number = 0.02
): Promise<StopLossResult[]> {
  const results: StopLossResult[] = [];

  for (const position of unprotectedPositions) {
    const result = await createStopLossForPosition(
      exchangeName,
      credentials,
      position,
      stopLossPercentage
    );
    results.push(result);
  }

  return results;
}


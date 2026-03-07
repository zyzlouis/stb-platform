/**
 * 策略服务
 * 实现交易策略逻辑
 */
import {
  marketBuy,
  marketSell,
  createStopLossOrder,
  cancelOrder,
  type ExchangeName,
  type ExchangeCredentials,
} from './exchange';
import { StrategyLogger } from './strategyLogger';

export interface OpenPositionParams {
  exchangeName: ExchangeName;
  credentials: ExchangeCredentials;
  symbol: string;
  amount: number; // USDT 金额
  logger?: StrategyLogger; // 可选的日志记录器
}

export interface OpenPositionResult {
  success: boolean;
  buyOrder: {
    orderId: string;
    symbol: string;
    amount: number;
    cost: number;
    price: number;
  };
  stopLossOrder?: {
    orderId: string;
    symbol: string;
    amount: number;
    stopPrice: number;
    limitPrice: number;
  };
  rollbackExecuted?: boolean;
  error?: string;
}

export interface UpdateStopLossParams {
  exchangeName: ExchangeName;
  credentials: ExchangeCredentials;
  symbol: string;
  amount: number; // 持仓数量
  oldStopLossOrderId: string;
  newStopPrice: number;
  logger?: StrategyLogger; // 可选的日志记录器
  reason?: 'break_even' | 'trailing_stop'; // 更新原因
  entryPrice?: number; // 入场价（保本时需要）
  highestPrice?: number; // 最高价（移动止盈时需要）
  currentPrice?: number; // 当前价
}

export interface UpdateStopLossResult {
  success: boolean;
  oldOrderId: string;
  newStopLossOrder?: {
    orderId: string;
    symbol: string;
    amount: number;
    stopPrice: number;
    limitPrice: number;
  };
  error?: string;
}

/**
 * 开仓流程
 * 1. 市价买入
 * 2. 挂止损单（止损价 = 入场价 × 0.98）
 * 3. 如果挂单失败，自动市价卖出（风控回滚）
 */
export async function openPosition(
  params: OpenPositionParams
): Promise<OpenPositionResult> {
  const { exchangeName, credentials, symbol, amount, logger } = params;

  try {
    // 步骤 1: 市价买入
    const buyOrder = await marketBuy(exchangeName, credentials, symbol, amount);

    // 记录开仓买入事件
    if (logger) {
      logger.logPositionOpened({
        symbol: buyOrder.symbol,
        orderId: buyOrder.orderId,
        amount: buyOrder.amount,
        price: buyOrder.price,
        cost: buyOrder.cost,
      });
    }

    // 计算止损价格：入场价 × 0.98（2% 止损）
    const entryPrice = buyOrder.price;
    const stopPrice = entryPrice * 0.98;
    // 限价略低于止损价，确保能成交
    const limitPrice = stopPrice * 0.999;

    try {
      // 步骤 2: 挂止损单
      const stopLossOrder = await createStopLossOrder(
        exchangeName,
        credentials,
        symbol,
        buyOrder.amount,
        stopPrice,
        limitPrice
      );

      // 记录止损单挂单事件
      if (logger) {
        logger.logStopLossCreated({
          symbol: stopLossOrder.symbol,
          orderId: stopLossOrder.orderId,
          amount: stopLossOrder.amount,
          stopPrice: stopLossOrder.stopPrice,
          limitPrice: stopLossOrder.limitPrice,
        });
      }

      return {
        success: true,
        buyOrder: {
          orderId: buyOrder.orderId,
          symbol: buyOrder.symbol,
          amount: buyOrder.amount,
          cost: buyOrder.cost,
          price: buyOrder.price,
        },
        stopLossOrder: {
          orderId: stopLossOrder.orderId,
          symbol: stopLossOrder.symbol,
          amount: stopLossOrder.amount,
          stopPrice: stopLossOrder.stopPrice,
          limitPrice: stopLossOrder.limitPrice,
        },
      };
    } catch (stopLossError) {
      // 步骤 3: 风控回滚 - 挂单失败，市价卖出
      try {
        await marketSell(exchangeName, credentials, symbol, buyOrder.amount);

        // 记录风控回滚成功事件
        if (logger) {
          logger.logRiskRollback({
            symbol: buyOrder.symbol,
            amount: buyOrder.amount,
            reason: `止损单挂单失败: ${stopLossError instanceof Error ? stopLossError.message : '未知错误'}`,
            rollbackSuccess: true,
          });
        }

        return {
          success: false,
          buyOrder: {
            orderId: buyOrder.orderId,
            symbol: buyOrder.symbol,
            amount: buyOrder.amount,
            cost: buyOrder.cost,
            price: buyOrder.price,
          },
          rollbackExecuted: true,
          error: `止损单挂单失败，已执行风控回滚: ${
            stopLossError instanceof Error ? stopLossError.message : '未知错误'
          }`,
        };
      } catch (rollbackError) {
        // 记录风控回滚失败事件
        if (logger) {
          logger.logRiskRollback({
            symbol: buyOrder.symbol,
            amount: buyOrder.amount,
            reason: `止损单挂单失败且回滚失败: ${rollbackError instanceof Error ? rollbackError.message : '未知错误'}`,
            rollbackSuccess: false,
          });
        }

        return {
          success: false,
          buyOrder: {
            orderId: buyOrder.orderId,
            symbol: buyOrder.symbol,
            amount: buyOrder.amount,
            cost: buyOrder.cost,
            price: buyOrder.price,
          },
          rollbackExecuted: false,
          error: `止损单挂单失败且风控回滚失败: ${
            rollbackError instanceof Error ? rollbackError.message : '未知错误'
          }`,
        };
      }
    }
  } catch (buyError) {
    throw new Error(
      `市价买入失败: ${buyError instanceof Error ? buyError.message : '未知错误'}`
    );
  }
}

/**
 * 更新止损单
 * 1. 撤销旧止损单
 * 2. 挂新止损单
 */
export async function updateStopLoss(
  params: UpdateStopLossParams
): Promise<UpdateStopLossResult> {
  const {
    exchangeName,
    credentials,
    symbol,
    amount,
    oldStopLossOrderId,
    newStopPrice,
    logger,
    reason,
    entryPrice,
    highestPrice,
    currentPrice,
  } = params;

  try {
    // 步骤 1: 撤销旧止损单
    await cancelOrder(exchangeName, credentials, oldStopLossOrderId, symbol);

    // 步骤 2: 挂新止损单
    const limitPrice = newStopPrice * 0.999;
    const newStopLossOrder = await createStopLossOrder(
      exchangeName,
      credentials,
      symbol,
      amount,
      newStopPrice,
      limitPrice
    );

    // 记录保本或移动止盈触发事件
    if (logger && reason === 'break_even' && entryPrice && currentPrice) {
      logger.logBreakEvenTriggered({
        symbol,
        entryPrice,
        currentPrice,
        newStopPrice,
        oldStopLossOrderId,
        newStopLossOrderId: newStopLossOrder.orderId,
      });
    } else if (logger && reason === 'trailing_stop' && highestPrice && currentPrice) {
      logger.logTrailingStopTriggered({
        symbol,
        highestPrice,
        currentPrice,
        newStopPrice,
        oldStopLossOrderId,
        newStopLossOrderId: newStopLossOrder.orderId,
      });
    }

    return {
      success: true,
      oldOrderId: oldStopLossOrderId,
      newStopLossOrder: {
        orderId: newStopLossOrder.orderId,
        symbol: newStopLossOrder.symbol,
        amount: newStopLossOrder.amount,
        stopPrice: newStopLossOrder.stopPrice,
        limitPrice: newStopLossOrder.limitPrice,
      },
    };
  } catch (error) {
    return {
      success: false,
      oldOrderId: oldStopLossOrderId,
      error: error instanceof Error ? error.message : '更新止损单失败',
    };
  }
}

/**
 * 保本逻辑
 * 当价格上涨 2% 时，将止损价更新为入场价（保本）
 */
export function shouldBreakEven(entryPrice: number, currentPrice: number): boolean {
  const priceIncrease = (currentPrice - entryPrice) / entryPrice;
  return priceIncrease >= 0.02; // 上涨 2%
}

/**
 * 计算保本止损价
 */
export function calculateBreakEvenStopPrice(entryPrice: number): number {
  return entryPrice; // 保本：止损价 = 入场价
}

/**
 * 移动止盈逻辑
 * 当价格创新高时，返回 true
 */
export function shouldUpdateTrailingStop(
  currentPrice: number,
  highestPrice: number
): boolean {
  return currentPrice > highestPrice;
}

/**
 * 计算移动止盈止损价
 * 止损价 = 最高价 × 0.98（从最高价回撤 2%）
 */
export function calculateTrailingStopPrice(highestPrice: number): number {
  return highestPrice * 0.98;
}

/**
 * 更新最高价
 */
export function updateHighestPrice(
  currentPrice: number,
  currentHighestPrice: number
): number {
  return Math.max(currentPrice, currentHighestPrice);
}

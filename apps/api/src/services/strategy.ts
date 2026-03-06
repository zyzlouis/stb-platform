/**
 * 策略服务
 * 实现交易策略逻辑
 */
import {
  marketBuy,
  marketSell,
  createStopLossOrder,
  type ExchangeName,
  type ExchangeCredentials,
} from './exchange';

export interface OpenPositionParams {
  exchangeName: ExchangeName;
  credentials: ExchangeCredentials;
  symbol: string;
  amount: number; // USDT 金额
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

/**
 * 开仓流程
 * 1. 市价买入
 * 2. 挂止损单（止损价 = 入场价 × 0.98）
 * 3. 如果挂单失败，自动市价卖出（风控回滚）
 */
export async function openPosition(
  params: OpenPositionParams
): Promise<OpenPositionResult> {
  const { exchangeName, credentials, symbol, amount } = params;

  try {
    // 步骤 1: 市价买入
    const buyOrder = await marketBuy(exchangeName, credentials, symbol, amount);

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

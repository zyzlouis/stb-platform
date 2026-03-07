/**
 * 策略执行日志服务
 * 记录策略执行过程中的关键事件节点
 */

export enum StrategyEventType {
  POSITION_OPENED = 'POSITION_OPENED', // 开仓买入
  STOP_LOSS_CREATED = 'STOP_LOSS_CREATED', // 止损单挂单
  RISK_ROLLBACK = 'RISK_ROLLBACK', // 风控回滚
  BREAK_EVEN_TRIGGERED = 'BREAK_EVEN_TRIGGERED', // 保本触发
  TRAILING_STOP_TRIGGERED = 'TRAILING_STOP_TRIGGERED', // 移动止盈触发
  POSITION_CLOSED = 'POSITION_CLOSED', // 平仓
}

export interface StrategyLogEntry {
  timestamp: number;
  eventType: StrategyEventType;
  symbol: string;
  data: Record<string, any>;
  message: string;
}

export class StrategyLogger {
  private logs: StrategyLogEntry[] = [];

  /**
   * 记录开仓买入事件
   */
  logPositionOpened(params: {
    symbol: string;
    orderId: string;
    amount: number;
    price: number;
    cost: number;
  }): void {
    this.logs.push({
      timestamp: Date.now(),
      eventType: StrategyEventType.POSITION_OPENED,
      symbol: params.symbol,
      data: {
        orderId: params.orderId,
        amount: params.amount,
        price: params.price,
        cost: params.cost,
      },
      message: `开仓买入成功: ${params.symbol}, 数量: ${params.amount}, 价格: ${params.price}`,
    });
  }

  /**
   * 记录止损单挂单事件
   */
  logStopLossCreated(params: {
    symbol: string;
    orderId: string;
    amount: number;
    stopPrice: number;
    limitPrice: number;
  }): void {
    this.logs.push({
      timestamp: Date.now(),
      eventType: StrategyEventType.STOP_LOSS_CREATED,
      symbol: params.symbol,
      data: {
        orderId: params.orderId,
        amount: params.amount,
        stopPrice: params.stopPrice,
        limitPrice: params.limitPrice,
      },
      message: `止损单挂单成功: ${params.symbol}, 止损价: ${params.stopPrice}`,
    });
  }

  /**
   * 记录风控回滚事件
   */
  logRiskRollback(params: {
    symbol: string;
    amount: number;
    reason: string;
    rollbackSuccess: boolean;
  }): void {
    this.logs.push({
      timestamp: Date.now(),
      eventType: StrategyEventType.RISK_ROLLBACK,
      symbol: params.symbol,
      data: {
        amount: params.amount,
        reason: params.reason,
        rollbackSuccess: params.rollbackSuccess,
      },
      message: `风控回滚${params.rollbackSuccess ? '成功' : '失败'}: ${params.symbol}, 原因: ${params.reason}`,
    });
  }

  /**
   * 记录保本触发事件
   */
  logBreakEvenTriggered(params: {
    symbol: string;
    entryPrice: number;
    currentPrice: number;
    newStopPrice: number;
    oldStopLossOrderId: string;
    newStopLossOrderId: string;
  }): void {
    this.logs.push({
      timestamp: Date.now(),
      eventType: StrategyEventType.BREAK_EVEN_TRIGGERED,
      symbol: params.symbol,
      data: {
        entryPrice: params.entryPrice,
        currentPrice: params.currentPrice,
        newStopPrice: params.newStopPrice,
        oldStopLossOrderId: params.oldStopLossOrderId,
        newStopLossOrderId: params.newStopLossOrderId,
      },
      message: `保本触发: ${params.symbol}, 当前价: ${params.currentPrice}, 新止损价: ${params.newStopPrice}`,
    });
  }

  /**
   * 记录移动止盈触发事件
   */
  logTrailingStopTriggered(params: {
    symbol: string;
    highestPrice: number;
    currentPrice: number;
    newStopPrice: number;
    oldStopLossOrderId: string;
    newStopLossOrderId: string;
  }): void {
    this.logs.push({
      timestamp: Date.now(),
      eventType: StrategyEventType.TRAILING_STOP_TRIGGERED,
      symbol: params.symbol,
      data: {
        highestPrice: params.highestPrice,
        currentPrice: params.currentPrice,
        newStopPrice: params.newStopPrice,
        oldStopLossOrderId: params.oldStopLossOrderId,
        newStopLossOrderId: params.newStopLossOrderId,
      },
      message: `移动止盈触发: ${params.symbol}, 最高价: ${params.highestPrice}, 新止损价: ${params.newStopPrice}`,
    });
  }

  /**
   * 记录平仓事件
   */
  logPositionClosed(params: {
    symbol: string;
    orderId: string;
    amount: number;
    price: number;
    reason: string;
  }): void {
    this.logs.push({
      timestamp: Date.now(),
      eventType: StrategyEventType.POSITION_CLOSED,
      symbol: params.symbol,
      data: {
        orderId: params.orderId,
        amount: params.amount,
        price: params.price,
        reason: params.reason,
      },
      message: `平仓成功: ${params.symbol}, 数量: ${params.amount}, 价格: ${params.price}, 原因: ${params.reason}`,
    });
  }

  /**
   * 获取所有日志
   */
  getLogs(): StrategyLogEntry[] {
    return [...this.logs];
  }

  /**
   * 获取指定类型的日志
   */
  getLogsByType(eventType: StrategyEventType): StrategyLogEntry[] {
    return this.logs.filter((log) => log.eventType === eventType);
  }

  /**
   * 获取指定交易对的日志
   */
  getLogsBySymbol(symbol: string): StrategyLogEntry[] {
    return this.logs.filter((log) => log.symbol === symbol);
  }

  /**
   * 清空日志
   */
  clearLogs(): void {
    this.logs = [];
  }

  /**
   * 获取日志数量
   */
  getLogCount(): number {
    return this.logs.length;
  }
}

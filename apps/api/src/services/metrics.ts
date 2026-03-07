/**
 * 业务指标计算服务
 * 计算 GMV、挽回损失等业务指标
 */

export interface TradeRecord {
  id: string;
  symbol: string;
  exchange: string;
  entryPrice: number;
  exitPrice?: number;
  amount: number;
  cost: number;
  exitValue?: number;
  pnl?: number;
  status: 'open' | 'closed' | 'rollback';
  openedAt: number;
  closedAt?: number;
}

export interface GMVResult {
  totalGMV: number; // 累计交易量（USDT）
  tradeCount: number; // 交易笔数
  period: string; // 统计周期
}

export interface SavedCapitalResult {
  totalSaved: number; // 累计挽回本金（USDT）
  rollbackCount: number; // 风控回滚次数
  successRate: number; // 风控成功率
}

/**
 * 计算 GMV（累计交易量）
 * GMV = 所有交易的成本总和
 */
export function calculateGMV(trades: TradeRecord[]): GMVResult {
  const totalGMV = trades.reduce((sum, trade) => sum + trade.cost, 0);
  const tradeCount = trades.length;

  return {
    totalGMV,
    tradeCount,
    period: 'all-time',
  };
}

/**
 * 计算指定时间范围内的 GMV
 */
export function calculateGMVByPeriod(
  trades: TradeRecord[],
  startTime: number,
  endTime: number
): GMVResult {
  const filteredTrades = trades.filter(
    (trade) => trade.openedAt >= startTime && trade.openedAt <= endTime
  );

  return {
    ...calculateGMV(filteredTrades),
    period: `${new Date(startTime).toISOString()} - ${new Date(endTime).toISOString()}`,
  };
}

/**
 * 计算挽回损失
 * 挽回损失 = 风控回滚成功的交易，避免的潜在损失
 *
 * 计算逻辑：
 * 1. 找出所有风控回滚的交易
 * 2. 假设没有风控，这些交易会继续持有直到止损触发
 * 3. 挽回金额 = 入场成本 - 假设止损后的价值
 * 4. 假设止损价为入场价 × 0.98，则挽回 = 成本 × 0.02
 */
export function calculateSavedCapital(trades: TradeRecord[]): SavedCapitalResult {
  const rollbackTrades = trades.filter((trade) => trade.status === 'rollback');
  const rollbackCount = rollbackTrades.length;

  // 计算挽回金额：假设每次回滚避免了 2% 的损失
  const totalSaved = rollbackTrades.reduce((sum, trade) => {
    // 挽回金额 = 成本 × 2%（止损幅度）
    const saved = trade.cost * 0.02;
    return sum + saved;
  }, 0);

  // 计算风控成功率：回滚次数 / 总交易次数
  const successRate = trades.length > 0 ? (rollbackCount / trades.length) * 100 : 0;

  return {
    totalSaved,
    rollbackCount,
    successRate,
  };
}

/**
 * 计算每日 GMV
 * 返回按日期分组的 GMV 数据，用于绘制趋势图
 */
export function calculateDailyGMV(trades: TradeRecord[]): Array<{
  date: string;
  gmv: number;
  count: number;
}> {
  // 按日期分组
  const dailyMap = new Map<string, { gmv: number; count: number }>();

  trades.forEach((trade) => {
    const date = new Date(trade.openedAt).toISOString().split('T')[0];
    const existing = dailyMap.get(date) || { gmv: 0, count: 0 };

    dailyMap.set(date, {
      gmv: existing.gmv + trade.cost,
      count: existing.count + 1,
    });
  });

  // 转换为数组并排序
  return Array.from(dailyMap.entries())
    .map(([date, data]) => ({
      date,
      gmv: data.gmv,
      count: data.count,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * 计算累计 GMV（用于折线图）
 * 返回累计值，而不是每日值
 */
export function calculateCumulativeGMV(trades: TradeRecord[]): Array<{
  date: string;
  cumulativeGMV: number;
  count: number;
}> {
  const dailyData = calculateDailyGMV(trades);
  let cumulative = 0;

  return dailyData.map((day) => {
    cumulative += day.gmv;
    return {
      date: day.date,
      cumulativeGMV: cumulative,
      count: day.count,
    };
  });
}

/**
 * 生成模拟交易数据（用于测试和演示）
 */
export function generateMockTrades(count: number = 10): TradeRecord[] {
  const trades: TradeRecord[] = [];
  const now = Date.now();
  const symbols = ['BTC/USDT', 'ETH/USDT'];
  const exchanges = ['binance', 'okx'];

  for (let i = 0; i < count; i++) {
    const symbol = symbols[Math.floor(Math.random() * symbols.length)];
    const exchange = exchanges[Math.floor(Math.random() * exchanges.length)];
    const cost = 500 + Math.random() * 4500; // 500-5000 USDT
    const entryPrice = symbol === 'BTC/USDT' ? 50000 + Math.random() * 10000 : 3000 + Math.random() * 1000;
    const amount = cost / entryPrice;

    // 80% 正常交易，20% 回滚
    const isRollback = Math.random() < 0.2;
    const status = isRollback ? 'rollback' : Math.random() < 0.5 ? 'open' : 'closed';

    const openedAt = now - Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000); // 过去 30 天内

    const trade: TradeRecord = {
      id: `trade-${i + 1}`,
      symbol,
      exchange,
      entryPrice,
      amount,
      cost,
      status: status as 'open' | 'closed' | 'rollback',
      openedAt,
    };

    // 如果是已关闭的交易，添加退出信息
    if (status === 'closed') {
      const priceChange = (Math.random() - 0.5) * 0.1; // ±5% 价格变化
      trade.exitPrice = entryPrice * (1 + priceChange);
      trade.exitValue = trade.exitPrice * amount;
      trade.pnl = trade.exitValue - cost;
      trade.closedAt = openedAt + Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000); // 7 天内平仓
    }

    trades.push(trade);
  }

  return trades.sort((a, b) => a.openedAt - b.openedAt);
}

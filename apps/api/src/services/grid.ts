/**
 * 网格交易策略服务
 * 一键启动/停止网格交易
 */
import { prisma } from '../utils/prisma';
import { decrypt } from '../utils/crypto';
import ccxt from 'ccxt';
import type { ExchangeName } from './exchange';

export interface GridConfig {
  userId: string;
  exchange: ExchangeName;
  symbol: string;
  investment: number; // USDT
  gridCount?: number; // 默认 10
  gridProfit?: number; // 默认 2%
}

export interface GridStatus {
  id: string;
  status: 'running' | 'stopped';
  symbol: string;
  investment: number;
  totalProfit: number;
  openOrders: number;
  filledOrders: number;
  currentPrice?: number;
}

// 默认网格参数
const DEFAULT_GRID_COUNT = 10;
const DEFAULT_GRID_PROFIT = 0.02; // 2%
const GRID_RANGE = 0.1; // 10% 价格区间

/**
 * 获取用户的解密 API 凭证
 */
async function getUserCredentials(userId: string, exchange: ExchangeName) {
  const credential = await prisma.apiCredential.findFirst({
    where: { userId, exchange },
  });

  if (!credential) {
    throw new Error('未找到 API 凭证，请先在设置页保存');
  }

  return {
    apiKey: decrypt(credential.apiKey),
    secret: decrypt(credential.secretKey),
  };
}

/**
 * 获取当前市场价格
 */
async function getCurrentPrice(exchange: ExchangeName, credentials: { apiKey: string; secret: string }, symbol: string): Promise<number> {
  const exchangeInstance = new ccxt[exchange]({
    apiKey: credentials.apiKey,
    secret: credentials.secret,
  });

  const ticker = await exchangeInstance.fetchTicker(symbol);
  return Number(ticker.last);
}

/**
 * 启动网格策略
 */
export interface GridInstance {
  id: string;
  userId: string;
  exchange: string;
  symbol: string;
  investment: number | any;
  gridCount: number;
  gridProfit: number | any;
  status: string;
  totalProfit: number | any;
  createdAt: Date;
  updatedAt: Date;
}

export async function startGrid(config: GridConfig): Promise<GridInstance> {
  const { userId, exchange, symbol, investment } = config;
  const gridCount = config.gridCount || DEFAULT_GRID_COUNT;
  const gridProfit = config.gridProfit || DEFAULT_GRID_PROFIT;

  // 1. 获取 API 凭证
  const credentials = await getUserCredentials(userId, exchange);

  // 2. 获取当前价格
  const currentPrice = await getCurrentPrice(exchange, credentials, symbol);

  // 3. 计算网格价格区间
  const minPrice = currentPrice * (1 - GRID_RANGE / 2);
  const maxPrice = currentPrice * (1 + GRID_RANGE / 2);
  const gridStep = (maxPrice - minPrice) / gridCount;

  // 4. 计算每格下单数量
  const totalInvestment = Number(investment);
  const amountPerGrid = (totalInvestment / gridCount) / currentPrice;

  // 5. 创建网格实例
  const gridInstance = await prisma.gridInstance.create({
    data: {
      userId,
      exchange,
      symbol,
      investment: totalInvestment,
      gridCount,
      gridProfit,
      status: 'running',
    },
  });

  // 6. 创建网格订单（买单）
  const exchangeInstance = new ccxt[exchange]({
    apiKey: credentials.apiKey,
    secret: credentials.secret,
  });

  const orders = [];
  for (let i = 0; i < gridCount; i++) {
    const buyPrice = minPrice + gridStep * i;
    const sellPrice = buyPrice * (1 + gridProfit);

    try {
      // 挂买单
      await exchangeInstance.createLimitBuyOrder(symbol, amountPerGrid, buyPrice);

      await prisma.gridOrder.create({
        data: {
          instanceId: gridInstance.id,
          side: 'buy',
          price: buyPrice,
          amount: amountPerGrid,
          status: 'pending',
          gridPrice: sellPrice,
        },
      });
      orders.push({ side: 'buy', price: buyPrice, status: 'pending' });
    } catch (error) {
      console.error(`Failed to create grid order at ${buyPrice}:`, error);
    }
  }

  return gridInstance;
}

/**
 * 停止网格策略
 */
export async function stopGrid(userId: string): Promise<{ success: boolean; totalProfit: number }> {
  // 1. 查找运行中的网格实例
  const gridInstance = await prisma.gridInstance.findFirst({
    where: { userId, status: 'running' },
    include: { gridOrders: true },
  });

  if (!gridInstance) {
    throw new Error('没有运行中的网格策略');
  }

  // 2. 获取 API 凭证
  const credentials = await getUserCredentials(userId, gridInstance.exchange as ExchangeName);

  // 3. 撤销所有未成交挂单
  const exchangeInstance = new ccxt[gridInstance.exchange as ExchangeName]({
    apiKey: credentials.apiKey,
    secret: credentials.secret,
  });

  try {
    const openOrders = await exchangeInstance.fetchOpenOrders(gridInstance.symbol);
    for (const order of openOrders) {
      try {
        await exchangeInstance.cancelOrder(order.id, gridInstance.symbol);
      } catch (e) {
        console.error('Failed to cancel order:', e);
      }
    }
  } catch (e) {
    console.error('Failed to fetch open orders:', e);
  }

  // 4. 更新数据库订单状态
  await prisma.gridOrder.updateMany({
    where: { instanceId: gridInstance.id, status: 'pending' },
    data: { status: 'cancelled' },
  });

  // 5. 市价平仓所有持仓
  try {
    const positions = await exchangeInstance.fetchPositions();
    const symbolPosition = positions.find(
      (p: any) => p.symbol === gridInstance.symbol && p.contracts && Math.abs(Number(p.contracts)) > 0
    );

    if (symbolPosition && Number(symbolPosition.contracts) !== 0) {
      const side = Number(symbolPosition.contracts) > 0 ? 'sell' : 'buy';
      await exchangeInstance.createMarketOrder(gridInstance.symbol, side, Math.abs(Number(symbolPosition.contracts)));
    }
  } catch (e) {
    console.error('Failed to close positions:', e);
  }

  // 6. 计算总收益
  const filledOrders = await prisma.gridOrder.findMany({
    where: { instanceId: gridInstance.id, status: 'filled' },
  });

  let totalProfit = 0;
  for (const order of filledOrders) {
    if (order.profit) {
      totalProfit += Number(order.profit);
    }
  }

  // 7. 更新实例状态
  await prisma.gridInstance.update({
    where: { id: gridInstance.id },
    data: {
      status: 'stopped',
      totalProfit,
    },
  });

  return { success: true, totalProfit };
}

/**
 * 获取网格状态
 */
export async function getGridStatus(userId: string): Promise<GridStatus | null> {
  const gridInstance = await prisma.gridInstance.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: { gridOrders: true },
  });

  if (!gridInstance) {
    return null;
  }

  let currentPrice: number | undefined;
  if (gridInstance.status === 'running') {
    try {
      const credentials = await getUserCredentials(userId, gridInstance.exchange as ExchangeName);
      currentPrice = await getCurrentPrice(gridInstance.exchange as ExchangeName, credentials, gridInstance.symbol);
    } catch (e) {
      console.error('Failed to get current price:', e);
    }
  }

  const openOrders = gridInstance.gridOrders.filter((o) => o.status === 'pending');
  const filledOrders = gridInstance.gridOrders.filter((o) => o.status === 'filled');

  return {
    id: gridInstance.id,
    status: gridInstance.status as 'running' | 'stopped',
    symbol: gridInstance.symbol,
    investment: Number(gridInstance.investment),
    totalProfit: Number(gridInstance.totalProfit),
    openOrders: openOrders.length,
    filledOrders: filledOrders.length,
    currentPrice,
  };
}

/**
 * 检查订单状态并执行成交联动
 */
export async function checkAndExecuteGrid(userId: string): Promise<void> {
  const gridInstance = await prisma.gridInstance.findFirst({
    where: { userId, status: 'running' },
    include: { gridOrders: true },
  });

  if (!gridInstance) {
    return;
  }

  const credentials = await getUserCredentials(userId, gridInstance.exchange as ExchangeName);
  const exchangeInstance = new ccxt[gridInstance.exchange as ExchangeName]({
    apiKey: credentials.apiKey,
    secret: credentials.secret,
  });

  // 检查未成交订单状态
  const pendingOrders = gridInstance.gridOrders.filter((o) => o.status === 'pending');

  for (const order of pendingOrders) {
    try {
      const exchangeOrders = await exchangeInstance.fetchOpenOrders(gridInstance.symbol);
      const isStillOpen = exchangeOrders.some((o: any) => o.id === order.id);

      if (!isStillOpen) {
        // 订单已成交
        await prisma.gridOrder.update({
          where: { id: order.id },
          data: {
            status: 'filled',
            filledAt: new Date(),
            profit: Number(order.gridPrice) - Number(order.price),
          },
        });

        // 联动挂卖单
        if (order.side === 'buy') {
          try {
            await exchangeInstance.createLimitSellOrder(
              gridInstance.symbol,
              Number(order.amount),
              Number(order.gridPrice)
            );
          } catch (e) {
            console.error('Failed to create联动卖单:', e);
          }
        }
      }
    } catch (e) {
      console.error('Failed to check order status:', e);
    }
  }

  // 检查价格是否突破网格区间
  try {
    const currentPrice = await getCurrentPrice(gridInstance.exchange as ExchangeName, credentials, gridInstance.symbol);
    const investment = Number(gridInstance.investment);
    const minPrice = (investment * (1 - GRID_RANGE / 2)) / investment * currentPrice;
    const maxPrice = (investment * (1 + GRID_RANGE / 2)) / investment * currentPrice;

    // 如果价格突破区间 5%，自动停止
    const gridCount = gridInstance.gridCount;
    const gridStep = (maxPrice - minPrice) / gridCount;
    const upperBound = maxPrice + gridStep * 2;
    const lowerBound = minPrice - gridStep * 2;

    if (currentPrice > upperBound || currentPrice < lowerBound) {
      console.log(`Price ${currentPrice} out of grid range, stopping...`);
      await stopGrid(userId);
    }
  } catch (e) {
    console.error('Failed to check price range:', e);
  }
}

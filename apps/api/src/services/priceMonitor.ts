/**
 * 价格监控服务
 * 使用轮询方式获取实时价格
 */
import ccxt from 'ccxt';
import { EventEmitter } from 'events';
import type { ExchangeName, ExchangeCredentials } from './exchange';

export interface PriceUpdate {
  symbol: string;
  price: number;
  timestamp: number;
}

export class PriceMonitor extends EventEmitter {
  private exchange: any;
  private watchedSymbols: Map<string, NodeJS.Timeout> = new Map();
  private pollInterval: number = 1000; // 1 秒轮询一次

  constructor(exchangeName: ExchangeName, credentials?: ExchangeCredentials) {
    super();

    // 创建交易所实例
    const ExchangeClass = ccxt[exchangeName];

    if (credentials) {
      this.exchange = new ExchangeClass({
        apiKey: credentials.apiKey,
        secret: credentials.secret,
        enableRateLimit: true,
      });
    } else {
      // 公开数据不需要 API Key
      this.exchange = new ExchangeClass({
        enableRateLimit: true,
      });
    }
  }

  /**
   * 开始监控价格
   */
  async start(symbol: string): Promise<void> {
    if (this.watchedSymbols.has(symbol)) {
      return;
    }

    // 立即获取一次价格
    await this.fetchAndEmitPrice(symbol);

    // 启动定时轮询
    const timer = setInterval(async () => {
      await this.fetchAndEmitPrice(symbol);
    }, this.pollInterval);

    this.watchedSymbols.set(symbol, timer);
  }

  /**
   * 获取并发送价格更新
   */
  private async fetchAndEmitPrice(symbol: string): Promise<void> {
    try {
      const ticker = await this.exchange.fetchTicker(symbol);

      const priceUpdate: PriceUpdate = {
        symbol: ticker.symbol,
        price: ticker.last || ticker.close,
        timestamp: ticker.timestamp || Date.now(),
      };

      this.emit('price', priceUpdate);
    } catch (error) {
      this.emit('error', {
        symbol,
        error: error instanceof Error ? error.message : '未知错误',
      });
    }
  }

  /**
   * 停止监控价格
   */
  async stop(symbol?: string): Promise<void> {
    if (symbol) {
      const timer = this.watchedSymbols.get(symbol);
      if (timer) {
        clearInterval(timer);
        this.watchedSymbols.delete(symbol);
      }
    } else {
      // 停止所有监控
      for (const timer of this.watchedSymbols.values()) {
        clearInterval(timer);
      }
      this.watchedSymbols.clear();
    }

    // 关闭连接
    if (this.watchedSymbols.size === 0 && this.exchange.has['close']) {
      await this.exchange.close();
    }
  }

  /**
   * 获取当前监控的交易对
   */
  getWatchedSymbols(): string[] {
    return Array.from(this.watchedSymbols.keys());
  }

  /**
   * 设置轮询间隔（毫秒）
   */
  setPollInterval(interval: number): void {
    this.pollInterval = interval;
  }
}

/**
 * 创建价格监控实例
 */
export function createPriceMonitor(
  exchangeName: ExchangeName,
  credentials?: ExchangeCredentials
): PriceMonitor {
  return new PriceMonitor(exchangeName, credentials);
}

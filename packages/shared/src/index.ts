/**
 * STB Shared Types
 * 前后端共享的类型定义
 */

export interface User {
  id: string;
  createdAt: Date;
}

export interface ApiCredential {
  id: string;
  userId: string;
  exchange: 'binance' | 'okx';
  apiKey: string;
  secretKey: string;
}

export interface Order {
  id: string;
  userId: string;
  exchange: string;
  symbol: string;
  side: 'buy' | 'sell';
  type: 'market' | 'limit';
  amount: number;
  price?: number;
  nominalValue: number;
  exitValue?: number;
  status: 'pending' | 'filled' | 'cancelled';
  statusReason?: 'USER_MANUAL_CLOSE' | 'STRATEGY_SL_TRIGGER';
}

export const SUPPORTED_EXCHANGES = ['binance', 'okx'] as const;
export const SUPPORTED_SYMBOLS = ['BTC/USDT', 'ETH/USDT'] as const;
export const MIN_ORDER_AMOUNT = 500; // USDT

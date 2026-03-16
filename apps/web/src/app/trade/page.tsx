'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';

type ExchangeName = 'binance' | 'okx';
type TradingSymbol = 'BTC/USDT' | 'ETH/USDT';

interface TradeResult {
  success: boolean;
  message: string;
  data?: {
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
  };
}

export default function TradePage() {
  // 登录检查
  useAuth();

  const [exchange, setExchange] = useState<ExchangeName>('binance');
  const [symbol, setSymbol] = useState<TradingSymbol>('BTC/USDT');
  const [amount, setAmount] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [secret, setSecret] = useState('');
  const [trading, setTrading] = useState(false);
  const [tradeResult, setTradeResult] = useState<TradeResult | null>(null);

  const handleTrade = async () => {
    // 验证输入
    if (!apiKey || !secret) {
      setTradeResult({
        success: false,
        message: '请先配置 API 凭证',
      });
      return;
    }

    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum < 10) {
      setTradeResult({
        success: false,
        message: '请输入有效金额（最小 10 USDT）',
      });
      return;
    }

    setTrading(true);
    setTradeResult(null);

    try {
      const response = await fetch('http://localhost:4000/api/strategy/open-position', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          exchange,
          apiKey,
          secret,
          symbol,
          amount: amountNum,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setTradeResult({
          success: true,
          message: '开仓成功！已自动设置止损单',
          data: data.data,
        });
      } else {
        setTradeResult({
          success: false,
          message: data.message || data.error || '开仓失败',
          data: data.data,
        });
      }
    } catch (error) {
      setTradeResult({
        success: false,
        message: error instanceof Error ? error.message : '网络错误',
      });
    } finally {
      setTrading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* 导航 */}
        <div className="mb-6">
          <div className="flex gap-4">
            <Link
              href="/settings"
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              ← 返回设置
            </Link>
            <Link
              href="/positions"
              className="text-purple-600 hover:text-purple-700 font-medium"
            >
              查看持仓 →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左侧：交易下单区 */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">交易下单</h1>
            <p className="text-gray-600 mb-8">开仓即风控 - 自动止损</p>

            <div className="space-y-6">
              {/* API 凭证 */}
              <div>
                <label htmlFor="exchange" className="block text-sm font-medium text-gray-700 mb-2">
                  交易所
                </label>
                <select
                  id="exchange"
                  value={exchange}
                  onChange={(e) => setExchange(e.target.value as ExchangeName)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="exchange-select"
                >
                  <option value="binance">Binance</option>
                  <option value="okx">OKX</option>
                </select>
              </div>

              <div>
                <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-2">
                  API Key
                </label>
                <input
                  id="apiKey"
                  type="text"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="输入 API Key"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="api-key-input"
                />
              </div>

              <div>
                <label htmlFor="secret" className="block text-sm font-medium text-gray-700 mb-2">
                  Secret
                </label>
                <input
                  id="secret"
                  type="password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="输入 Secret"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="secret-input"
                />
              </div>

              {/* 交易参数 */}
              <div className="border-t pt-6">
                <label htmlFor="symbol" className="block text-sm font-medium text-gray-700 mb-2">
                  交易对
                </label>
                <select
                  id="symbol"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value as TradingSymbol)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="symbol-select"
                >
                  <option value="BTC/USDT">BTC/USDT</option>
                  <option value="ETH/USDT">ETH/USDT</option>
                </select>
              </div>

              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
                  金额（USDT）
                </label>
                <input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="最小 10 USDT"
                  min="10"
                  step="10"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="amount-input"
                />
                <p className="mt-1 text-sm text-gray-500">
                  建议金额：500 - 10000 USDT
                </p>
              </div>

              {/* 买入按钮 */}
              <button
                onClick={handleTrade}
                disabled={trading}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                data-testid="buy-button"
              >
                {trading ? '交易中...' : '市价买入'}
              </button>
            </div>
          </div>

          {/* 右侧：交易结果和说明 */}
          <div className="space-y-6">
            {/* 风控说明 */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">风控机制</h2>
              <div className="space-y-3 text-sm text-gray-700">
                <div className="flex items-start">
                  <span className="text-green-600 font-bold mr-2">✓</span>
                  <div>
                    <p className="font-medium">自动止损</p>
                    <p className="text-gray-600">入场价 × 0.98（2% 止损）</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="text-green-600 font-bold mr-2">✓</span>
                  <div>
                    <p className="font-medium">保本机制</p>
                    <p className="text-gray-600">价格上涨 2% 时触发保本</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="text-green-600 font-bold mr-2">✓</span>
                  <div>
                    <p className="font-medium">移动止盈</p>
                    <p className="text-gray-600">最高价回撤 2% 止盈</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="text-green-600 font-bold mr-2">✓</span>
                  <div>
                    <p className="font-medium">风控回滚</p>
                    <p className="text-gray-600">止损单失败自动平仓</p>
                  </div>
                </div>
              </div>
            </div>

            {/* 交易结果 */}
            {tradeResult && (
              <div
                className={`bg-white rounded-lg shadow-lg p-6 ${
                  tradeResult.success
                    ? 'border-l-4 border-green-500'
                    : 'border-l-4 border-red-500'
                }`}
                data-testid="trade-result"
              >
                <h2
                  className={`text-xl font-bold mb-4 ${
                    tradeResult.success ? 'text-green-800' : 'text-red-800'
                  }`}
                >
                  {tradeResult.success ? '✓ 交易成功' : '✗ 交易失败'}
                </h2>
                <p className="text-gray-700 mb-4">{tradeResult.message}</p>

                {tradeResult.data && (
                  <div className="space-y-3 text-sm">
                    {/* 买入订单信息 */}
                    {tradeResult.data.buyOrder && (
                      <div className="bg-gray-50 p-3 rounded">
                        <p className="font-medium text-gray-900 mb-2">买入订单</p>
                        <div className="space-y-1 text-gray-700">
                          <p>订单 ID: {tradeResult.data.buyOrder.orderId}</p>
                          <p>交易对: {tradeResult.data.buyOrder.symbol}</p>
                          <p>数量: {tradeResult.data.buyOrder.amount}</p>
                          <p>价格: ${tradeResult.data.buyOrder.price.toFixed(2)}</p>
                          <p>成本: ${tradeResult.data.buyOrder.cost.toFixed(2)}</p>
                        </div>
                      </div>
                    )}

                    {/* 止损单信息 */}
                    {tradeResult.data.stopLossOrder && (
                      <div className="bg-gray-50 p-3 rounded">
                        <p className="font-medium text-gray-900 mb-2">止损单</p>
                        <div className="space-y-1 text-gray-700">
                          <p>订单 ID: {tradeResult.data.stopLossOrder.orderId}</p>
                          <p>止损价: ${tradeResult.data.stopLossOrder.stopPrice.toFixed(2)}</p>
                          <p>限价: ${tradeResult.data.stopLossOrder.limitPrice.toFixed(2)}</p>
                        </div>
                      </div>
                    )}

                    {/* 回滚信息 */}
                    {tradeResult.data.rollbackExecuted && (
                      <div className="bg-yellow-50 p-3 rounded border border-yellow-200">
                        <p className="font-medium text-yellow-800">
                          ⚠️ 已执行风控回滚
                        </p>
                        <p className="text-sm text-yellow-700 mt-1">
                          止损单挂单失败，已自动平仓保护资金
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

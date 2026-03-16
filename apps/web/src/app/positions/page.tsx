'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';

interface Position {
  id: string;
  symbol: string;
  exchange: string;
  entryPrice: number;
  currentPrice: number;
  amount: number;
  cost: number;
  currentValue: number;
  pnl: number;
  pnlPercent: number;
  stopLossPrice: number;
  stopLossOrderId: string;
  status: 'active' | 'break_even' | 'trailing';
  openedAt: number;
  apiKey?: string;
  secret?: string;
}

interface ClosePositionResult {
  success: boolean;
  message: string;
}

export default function PositionsPage() {
  // 登录检查
  useAuth();

  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, _setLoading] = useState(false);
  const [error, _setError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState<string | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const [closeResult, setCloseResult] = useState<ClosePositionResult | null>(null);
  const [_priceUpdateTime, setPriceUpdateTime] = useState<number>(Date.now());
  const [autoRefresh, setAutoRefresh] = useState(true);

  // 模拟持仓数据（实际应该从后端 API 获取）
  useEffect(() => {
    // 这里可以添加从后端获取持仓数据的逻辑
    // 目前使用模拟数据展示 UI
    const mockPositions: Position[] = [
      {
        id: 'pos-1',
        symbol: 'BTC/USDT',
        exchange: 'binance',
        entryPrice: 50000,
        currentPrice: 51000,
        amount: 0.01,
        cost: 500,
        currentValue: 510,
        pnl: 10,
        pnlPercent: 2.0,
        stopLossPrice: 50000,
        stopLossOrderId: 'stop-123',
        status: 'break_even',
        openedAt: Date.now() - 3600000,
        apiKey: 'test-key',
        secret: 'test-secret',
      },
    ];

    // 仅在开发环境显示模拟数据
    if (process.env.NODE_ENV === 'development') {
      setPositions(mockPositions);
    }
  }, []);

  // 价格自动刷新
  useEffect(() => {
    if (!autoRefresh || positions.length === 0) return;

    const interval = setInterval(() => {
      // 模拟价格更新（实际应该从后端 API 或 WebSocket 获取）
      setPositions((prevPositions) =>
        prevPositions.map((position) => {
          // 模拟价格波动 ±0.5%
          const priceChange = position.currentPrice * (Math.random() * 0.01 - 0.005);
          const newPrice = position.currentPrice + priceChange;
          const newValue = newPrice * position.amount;
          const newPnl = newValue - position.cost;
          const newPnlPercent = (newPnl / position.cost) * 100;

          return {
            ...position,
            currentPrice: newPrice,
            currentValue: newValue,
            pnl: newPnl,
            pnlPercent: newPnlPercent,
          };
        })
      );

      setPriceUpdateTime(Date.now());
    }, 1000); // 每秒更新一次

    return () => clearInterval(interval);
  }, [autoRefresh, positions.length]);

  const handleClosePosition = async (position: Position) => {
    if (!position.apiKey || !position.secret) {
      setCloseResult({
        success: false,
        message: '缺少 API 凭证',
      });
      return;
    }

    setClosing(position.id);
    setCloseResult(null);

    try {
      // 调用后端 API 进行市价卖出
      const response = await fetch('http://localhost:4000/api/exchange/market-sell', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          exchange: position.exchange,
          apiKey: position.apiKey,
          secret: position.secret,
          symbol: position.symbol,
          amount: position.amount,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setCloseResult({
          success: true,
          message: '平仓成功',
        });

        // 从列表中移除该持仓
        setPositions((prev) => prev.filter((p) => p.id !== position.id));
        setConfirmClose(null);
      } else {
        setCloseResult({
          success: false,
          message: data.error || '平仓失败',
        });
      }
    } catch (error) {
      setCloseResult({
        success: false,
        message: error instanceof Error ? error.message : '网络错误',
      });
    } finally {
      setClosing(null);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatPercent = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return '初始止损';
      case 'break_even':
        return '已保本';
      case 'trailing':
        return '移动止盈中';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'break_even':
        return 'bg-green-100 text-green-800';
      case 'trailing':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* 导航 */}
        <div className="mb-6 flex justify-between items-center">
          <Link
            href="/trade"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← 返回交易
          </Link>
          <div className="flex items-center gap-4">
            {/* 价格更新指示器 */}
            <div className="flex items-center gap-2 text-sm text-gray-600" data-testid="price-update-indicator">
              <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
              <span>{autoRefresh ? '实时更新' : '已暂停'}</span>
            </div>
            {/* 自动刷新开关 */}
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                autoRefresh
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-gray-300 hover:bg-gray-400 text-gray-700'
              }`}
              data-testid="auto-refresh-toggle"
            >
              {autoRefresh ? '暂停刷新' : '开启刷新'}
            </button>
            <Link
              href="/"
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              返回首页
            </Link>
          </div>
        </div>

        {/* 页面标题 */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">持仓看板</h1>
          <p className="text-gray-600">实时监控持仓状态和盈亏</p>
        </div>

        {/* 持仓统计 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <p className="text-sm text-gray-600 mb-1">持仓数量</p>
            <p className="text-3xl font-bold text-gray-900" data-testid="position-count">
              {positions.length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <p className="text-sm text-gray-600 mb-1">总成本</p>
            <p className="text-3xl font-bold text-gray-900" data-testid="total-cost">
              {formatCurrency(positions.reduce((sum, p) => sum + p.cost, 0))}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <p className="text-sm text-gray-600 mb-1">总盈亏</p>
            <p
              className={`text-3xl font-bold ${
                positions.reduce((sum, p) => sum + p.pnl, 0) >= 0
                  ? 'text-green-600'
                  : 'text-red-600'
              }`}
              data-testid="total-pnl"
            >
              {formatCurrency(positions.reduce((sum, p) => sum + p.pnl, 0))}
            </p>
          </div>
        </div>

        {/* 平仓结果提示 */}
        {closeResult && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              closeResult.success
                ? 'bg-green-50 border border-green-200'
                : 'bg-red-50 border border-red-200'
            }`}
            data-testid="close-result"
          >
            <p
              className={`font-medium ${
                closeResult.success ? 'text-green-800' : 'text-red-800'
              }`}
            >
              {closeResult.success ? '✓ ' : '✗ '}
              {closeResult.message}
            </p>
          </div>
        )}

        {/* 持仓列表 */}
        {loading && (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <p className="text-gray-600">加载中...</p>
          </div>
        )}

        {error && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {!loading && !error && positions.length === 0 && (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center" data-testid="empty-state">
            <p className="text-gray-600 mb-4">暂无持仓</p>
            <Link
              href="/trade"
              className="inline-block bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
            >
              去交易
            </Link>
          </div>
        )}

        {!loading && !error && positions.length > 0 && (
          <div className="space-y-4">
            {positions.map((position) => (
              <div
                key={position.id}
                className="bg-white rounded-lg shadow-lg p-6"
                data-testid="position-card"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 左侧：基本信息 */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-2xl font-bold text-gray-900" data-testid="position-symbol">
                          {position.symbol}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {position.exchange.toUpperCase()}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                          position.status
                        )}`}
                        data-testid="position-status"
                      >
                        {getStatusText(position.status)}
                      </span>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">入场价</span>
                        <span className="font-medium" data-testid="entry-price">
                          {formatCurrency(position.entryPrice)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">当前价</span>
                        <span className="font-medium" data-testid="current-price">
                          {formatCurrency(position.currentPrice)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">持仓数量</span>
                        <span className="font-medium" data-testid="position-amount">
                          {position.amount}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">开仓时间</span>
                        <span className="font-medium">
                          {formatTime(position.openedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 右侧：盈亏和止损 */}
                  <div>
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <p className="text-sm text-gray-600 mb-2">浮动盈亏</p>
                      <div className="flex items-baseline gap-2">
                        <p
                          className={`text-3xl font-bold ${
                            position.pnl >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                          data-testid="position-pnl"
                        >
                          {formatCurrency(position.pnl)}
                        </p>
                        <p
                          className={`text-xl font-medium ${
                            position.pnl >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                          data-testid="position-pnl-percent"
                        >
                          {formatPercent(position.pnlPercent)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">成本</span>
                        <span className="font-medium">
                          {formatCurrency(position.cost)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">当前价值</span>
                        <span className="font-medium">
                          {formatCurrency(position.currentValue)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t pt-3">
                        <span className="text-gray-600">止损价</span>
                        <span className="font-medium text-red-600" data-testid="stop-loss-price">
                          {formatCurrency(position.stopLossPrice)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">止损单 ID</span>
                        <span className="font-mono text-xs text-gray-500">
                          {position.stopLossOrderId}
                        </span>
                      </div>
                    </div>

                    {/* 平仓按钮 */}
                    <button
                      onClick={() => setConfirmClose(position.id)}
                      disabled={closing === position.id}
                      className="w-full mt-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                      data-testid="close-position-button"
                    >
                      {closing === position.id ? '平仓中...' : '平仓'}
                    </button>
                  </div>
                </div>

                {/* 确认对话框 */}
                {confirmClose === position.id && (
                  <div
                    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
                    data-testid="confirm-dialog"
                  >
                    <div className="bg-white rounded-lg shadow-xl p-6 max-w-md mx-4">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">
                        确认平仓
                      </h3>
                      <p className="text-gray-700 mb-6">
                        确定要平仓 {position.symbol} 吗？
                        <br />
                        <span className="text-sm text-gray-600">
                          当前盈亏：
                          <span
                            className={
                              position.pnl >= 0 ? 'text-green-600' : 'text-red-600'
                            }
                          >
                            {formatCurrency(position.pnl)}
                          </span>
                        </span>
                      </p>
                      <div className="flex gap-4">
                        <button
                          onClick={() => setConfirmClose(null)}
                          className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-lg transition-colors"
                          data-testid="cancel-button"
                        >
                          取消
                        </button>
                        <button
                          onClick={() => handleClosePosition(position)}
                          disabled={closing === position.id}
                          className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                          data-testid="confirm-button"
                        >
                          {closing === position.id ? '平仓中...' : '确认平仓'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

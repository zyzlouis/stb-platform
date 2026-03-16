'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authFetch, isAuthenticated } from '@/lib/auth';
import { useAuth } from '@/lib/useAuth';

type ExchangeName = 'binance' | 'okx';

const API_BASE = 'http://localhost:4000';

interface GridStatus {
  id: string;
  status: 'running' | 'stopped';
  symbol: string;
  investment: number;
  totalProfit: number;
  openOrders: number;
  filledOrders: number;
  currentPrice?: number;
}

export default function GridPage() {
  // 登录检查
  useAuth();

  const router = useRouter();
  const [exchange, setExchange] = useState<ExchangeName>('binance');
  const [symbol, setSymbol] = useState('BTC/USDT');
  const [investment, setInvestment] = useState('5000');
  const [loading, setLoading] = useState(false);
  const [gridStatus, setGridStatus] = useState<GridStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // 轮询获取状态
  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/grid/status`);
      const data = await res.json();
      if (data.exists) {
        setGridStatus(data.data);
      } else {
        setGridStatus(null);
      }
    } catch (e) {
      console.error('Failed to fetch status:', e);
    }
  };

  const handleStart = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await authFetch(`${API_BASE}/api/grid/start`, {
        method: 'POST',
        body: JSON.stringify({
          exchange,
          symbol,
          investment: Number(investment),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess('✓ 网格交易已启动');
        fetchStatus();
      } else {
        setError(data.message || '启动失败');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '网络错误');
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    if (!confirm('确认停止网格交易并平仓所有持仓？')) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await authFetch(`${API_BASE}/api/grid/stop`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(`✓ 已停止，总收益: ${data.data.totalProfit.toFixed(2)} USDT`);
        fetchStatus();
      } else {
        setError(data.message || '停止失败');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '网络错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">📊 网格交易</h1>
          <p className="text-gray-600 mb-8">一键启动，自动低买高卖</p>

          {/* 运行状态 */}
          {gridStatus && (
            <div className={`mb-6 p-4 rounded-lg border ${
              gridStatus.status === 'running'
                ? 'bg-green-50 border-green-200'
                : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  gridStatus.status === 'running'
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-500 text-white'
                }`}>
                  {gridStatus.status === 'running' ? '运行中' : '已停止'}
                </span>
                <span className="text-2xl font-bold text-green-600">
                  +{gridStatus.totalProfit.toFixed(2)} USDT
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">当前价格</span>
                  <p className="font-medium">{gridStatus.currentPrice?.toFixed(2)} USDT</p>
                </div>
                <div>
                  <span className="text-gray-500">投入金额</span>
                  <p className="font-medium">{gridStatus.investment} USDT</p>
                </div>
                <div>
                  <span className="text-gray-500">挂单中</span>
                  <p className="font-medium">{gridStatus.openOrders} 单</p>
                </div>
                <div>
                  <span className="text-gray-500">已完成</span>
                  <p className="font-medium">{gridStatus.filledOrders} 单</p>
                </div>
              </div>
            </div>
          )}

          {/* 错误/成功消息 */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              ✗ {error}
            </div>
          )}
          {success && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
              {success}
            </div>
          )}

          {/* 配置表单 */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">交易所</label>
              <select
                value={exchange}
                onChange={(e) => setExchange(e.target.value as ExchangeName)}
                disabled={gridStatus?.status === 'running'}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100"
              >
                <option value="binance">Binance</option>
                <option value="okx">OKX</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">交易对</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                disabled={gridStatus?.status === 'running'}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100"
              >
                <option value="BTC/USDT">BTC/USDT</option>
                <option value="ETH/USDT">ETH/USDT</option>
                <option value="SOL/USDT">SOL/USDT</option>
                <option value="BNB/USDT">BNB/USDT</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">投入金额 (USDT)</label>
              <input
                type="number"
                value={investment}
                onChange={(e) => setInvestment(e.target.value)}
                disabled={gridStatus?.status === 'running'}
                min="100"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100"
              />
              <p className="mt-1 text-xs text-gray-500">最低 100 USDT</p>
            </div>

            {/* 按钮 */}
            <div className="pt-4">
              {!gridStatus || gridStatus.status === 'stopped' ? (
                <button
                  onClick={handleStart}
                  disabled={loading || Number(investment) < 100}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                >
                  {loading ? '启动中...' : '🔵 启动网格交易'}
                </button>
              ) : (
                <button
                  onClick={handleStop}
                  disabled={loading}
                  className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                >
                  {loading ? '停止中...' : '🛑 停止并平仓'}
                </button>
              )}
            </div>
          </div>

          {/* 说明 */}
          <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs text-gray-500 space-y-1">
            <p>📌 网格交易会在价格区间内自动低买高卖</p>
            <p>📌 投入金额将分为 10 份，在 10% 区间内自动挂单</p>
            <p>📌 每格利润默认 2%，成交后自动挂卖单</p>
            <p>📌 价格突破区间 5% 将自动停止</p>
          </div>
        </div>
      </div>
    </main>
  );
}

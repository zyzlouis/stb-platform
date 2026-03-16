'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';

interface GuardConfig {
  enabled: boolean;
  stopLossPercentage: number;
  scanIntervalMinutes: number;
  enabledSymbols: string[];
}

const AVAILABLE_SYMBOLS = [
  'BTC/USDT:USDT',
  'ETH/USDT:USDT',
  'SOL/USDT:USDT',
  'BNB/USDT:USDT',
];

export default function GuardPage() {
  // 登录检查
  useAuth();

  const [config, setConfig] = useState<GuardConfig>({
    enabled: false,
    stopLossPercentage: 2,
    scanIntervalMinutes: 5,
    enabledSymbols: ['BTC/USDT:USDT', 'ETH/USDT:USDT'],
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSave = async () => {
    setLoading(true);
    setMessage('');

    try {
      // 模拟保存（实际应该调用后端 API）
      await new Promise(resolve => setTimeout(resolve, 500));
      setMessage('配置保存成功！');
    } catch (error) {
      setMessage('保存失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const toggleSymbol = (symbol: string) => {
    setConfig(prev => ({
      ...prev,
      enabledSymbols: prev.enabledSymbols.includes(symbol)
        ? prev.enabledSymbols.filter(s => s !== symbol)
        : [...prev.enabledSymbols, symbol],
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* 头部 */}
        <div className="mb-8">
          <Link href="/" className="text-blue-600 hover:text-blue-700 mb-4 inline-block">
            ← 返回首页
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">智能监护配置</h1>
          <p className="text-gray-600 mt-2">自动扫描合约持仓，为无保护的持仓挂止损单</p>
        </div>

        {/* 配置卡片 */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          {/* 启用开关 */}
          <div className="mb-8 pb-8 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">启用监护</h2>
                <p className="text-gray-600 text-sm mt-1">
                  开启后将自动扫描您的合约持仓并挂止损单
                </p>
              </div>
              <button
                onClick={() => setConfig(prev => ({ ...prev, enabled: !prev.enabled }))}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                  config.enabled ? 'bg-green-500' : 'bg-gray-300'
                }`}
                data-testid="guard-enable-toggle"
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                    config.enabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 止损百分比 */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              止损百分比
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="1"
                max="10"
                step="0.5"
                value={config.stopLossPercentage}
                onChange={(e) => setConfig(prev => ({ ...prev, stopLossPercentage: parseFloat(e.target.value) }))}
                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                data-testid="stop-loss-percentage-slider"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="10"
                  step="0.5"
                  value={config.stopLossPercentage}
                  onChange={(e) => setConfig(prev => ({ ...prev, stopLossPercentage: parseFloat(e.target.value) }))}
                  className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center"
                  data-testid="stop-loss-percentage-input"
                />
                <span className="text-gray-600">%</span>
              </div>
            </div>
            <p className="text-gray-500 text-sm mt-2">
              多头止损价 = 开仓价 × (1 - {config.stopLossPercentage}%)，空头止损价 = 开仓价 × (1 + {config.stopLossPercentage}%)
            </p>
          </div>

          {/* 扫描频率 */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              扫描频率
            </label>
            <select
              value={config.scanIntervalMinutes}
              onChange={(e) => setConfig(prev => ({ ...prev, scanIntervalMinutes: parseInt(e.target.value) }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              data-testid="scan-interval-select"
            >
              <option value={1}>每 1 分钟</option>
              <option value={3}>每 3 分钟</option>
              <option value={5}>每 5 分钟（推荐）</option>
              <option value={10}>每 10 分钟</option>
              <option value={15}>每 15 分钟</option>
              <option value={30}>每 30 分钟</option>
            </select>
            <p className="text-gray-500 text-sm mt-2">
              系统将按此频率自动扫描您的持仓
            </p>
          </div>

          {/* 适用币种 */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              适用币种
            </label>
            <div className="grid grid-cols-2 gap-3">
              {AVAILABLE_SYMBOLS.map(symbol => (
                <button
                  key={symbol}
                  onClick={() => toggleSymbol(symbol)}
                  className={`px-4 py-3 rounded-lg border-2 transition-all ${
                    config.enabledSymbols.includes(symbol)
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                  }`}
                  data-testid={`symbol-${symbol}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{symbol.split('/')[0]}</span>
                    {config.enabledSymbols.includes(symbol) && (
                      <span className="text-blue-500">✓</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
            <p className="text-gray-500 text-sm mt-2">
              只为选中的币种自动挂止损单
            </p>
          </div>

          {/* 保存按钮 */}
          <div className="flex items-center gap-4">
            <button
              onClick={handleSave}
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              data-testid="save-config-button"
            >
              {loading ? '保存中...' : '保存配置'}
            </button>
            <Link
              href="/guard/logs"
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-medium hover:border-gray-400 transition-colors"
            >
              查看日志
            </Link>
          </div>

          {/* 消息提示 */}
          {message && (
            <div className={`mt-4 p-4 rounded-lg ${
              message.includes('成功') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            }`}>
              {message}
            </div>
          )}
        </div>

        {/* 说明卡片 */}
        <div className="bg-blue-50 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">工作原理</h3>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-1">1.</span>
              <span>系统按设定频率扫描您的合约持仓</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-1">2.</span>
              <span>识别没有止损单保护的持仓</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-1">3.</span>
              <span>自动为这些持仓挂上止损单</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-1">4.</span>
              <span>记录所有操作日志供您查看</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

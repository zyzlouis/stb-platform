'use client';

import { useState } from 'react';

type ExchangeName = 'binance' | 'okx';

interface TestResult {
  success: boolean;
  message: string;
  balance?: Record<string, unknown>;
}

export default function SettingsPage() {
  const [exchange, setExchange] = useState<ExchangeName>('binance');
  const [apiKey, setApiKey] = useState('');
  const [secret, setSecret] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  const handleTestConnection = async () => {
    if (!apiKey || !secret) {
      setTestResult({
        success: false,
        message: '请输入 API Key 和 Secret',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const response = await fetch('http://localhost:4000/api/exchange/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          exchange,
          apiKey,
          secret,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setTestResult({
          success: true,
          message: data.message || '连接成功',
          balance: data.balance,
        });
      } else {
        setTestResult({
          success: false,
          message: data.error || '连接失败',
        });
      }
    } catch (error) {
      setTestResult({
        success: false,
        message: error instanceof Error ? error.message : '网络错误',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">API 设置</h1>
          <p className="text-gray-600 mb-8">配置交易所 API 凭证</p>

          <div className="space-y-6">
            {/* 交易所选择 */}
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

            {/* API Key */}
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

            {/* Secret */}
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

            {/* 测试按钮 */}
            <button
              onClick={handleTestConnection}
              disabled={testing}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              data-testid="test-connection-button"
            >
              {testing ? '测试中...' : '测试连接'}
            </button>

            {/* 测试结果 */}
            {testResult && (
              <div
                className={`p-4 rounded-lg ${
                  testResult.success
                    ? 'bg-green-50 border border-green-200'
                    : 'bg-red-50 border border-red-200'
                }`}
                data-testid="test-result"
              >
                <p
                  className={`font-medium ${
                    testResult.success ? 'text-green-800' : 'text-red-800'
                  }`}
                >
                  {testResult.success ? '✓ ' : '✗ '}
                  {testResult.message}
                </p>
                {testResult.success && testResult.balance && (
                  <div className="mt-2 text-sm text-gray-700">
                    <p className="font-medium">账户余额：</p>
                    <pre className="mt-1 bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                      {JSON.stringify(testResult.balance, null, 2)}
                    </pre>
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

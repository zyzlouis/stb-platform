'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authFetch, isAuthenticated } from '@/lib/auth';
import { useAuth } from '@/lib/useAuth';

type ExchangeName = 'binance' | 'okx';

const API_BASE = 'http://localhost:4000';

export default function SettingsPage() {
  // 登录检查
  useAuth();

  const router = useRouter();
  const [exchange, setExchange] = useState<ExchangeName>('binance');
  const [apiKey, setApiKey] = useState('');
  const [secret, setSecret] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [showPassphrase, setShowPassphrase] = useState(false);

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [savedExists, setSavedExists] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; balance?: Record<string, unknown> } | null>(null);

  // 检查登录状态
  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    loadSavedCredential();
  }, []);

  // 切换交易所时重新加载已保存凭证
  useEffect(() => {
    if (!isAuthenticated()) return;
    loadSavedCredential();
    setApiKey('');
    setSecret('');
    setPassphrase('');
    setTestResult(null);
    setStatusMsg(null);
  }, [exchange]);

  const loadSavedCredential = async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/credentials/${exchange}`);
      const data = await res.json();
      if (data.exists) {
        setSavedExists(true);
        setApiKey(data.apiKey);   // 脱敏值，仅用于展示
        setSecret(data.secret);
      } else {
        setSavedExists(false);
      }
    } catch {
      setSavedExists(false);
    }
  };

  const handleSave = async () => {
    // 验证必填字段
    if (!apiKey || apiKey.includes('****')) {
      setStatusMsg({ type: 'error', text: '请输入 API Key' });
      return;
    }
    if (!secret || secret.includes('****')) {
      setStatusMsg({ type: 'error', text: '请输入 Secret' });
      return;
    }
    if (exchange === 'okx' && !passphrase) {
      setStatusMsg({ type: 'error', text: 'OKX 需要填写 Passphrase' });
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await authFetch(`${API_BASE}/api/credentials`, {
        method: 'POST',
        body: JSON.stringify({ exchange, apiKey, secret, passphrase }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg({ type: 'success', text: '✓ 凭证已加密保存' });
        await loadSavedCredential();
      } else {
        setStatusMsg({ type: 'error', text: data.message || '保存失败' });
      }
    } catch (e) {
      setStatusMsg({ type: 'error', text: e instanceof Error ? e.message : '网络错误' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('确认删除已保存的 API 凭证？')) return;
    setDeleting(true);
    setStatusMsg(null);
    try {
      const res = await authFetch(`${API_BASE}/api/credentials/${exchange}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        setSavedExists(false);
        setApiKey('');
        setSecret('');
        setPassphrase('');
        setStatusMsg({ type: 'success', text: '凭证已删除' });
      } else {
        setStatusMsg({ type: 'error', text: data.message || '删除失败' });
      }
    } catch (e) {
      setStatusMsg({ type: 'error', text: e instanceof Error ? e.message : '网络错误' });
    } finally {
      setDeleting(false);
    }
  };

  const handleTestConnection = async () => {
    if (!apiKey) {
      setTestResult({ success: false, message: '请输入 API Key' });
      return;
    }
    if (!secret) {
      setTestResult({ success: false, message: '请输入 Secret' });
      return;
    }
    if (exchange === 'okx' && !passphrase) {
      setTestResult({ success: false, message: 'OKX 需要填写 Passphrase' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/exchange/test-connection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exchange, apiKey, secret, passphrase }),
      });
      const data = await res.json();
      if (res.ok) {
        setTestResult({ success: true, message: data.message || '连接成功', balance: data.balance });
      } else {
        setTestResult({ success: false, message: data.error || '连接失败' });
      }
    } catch (e) {
      setTestResult({ success: false, message: e instanceof Error ? e.message : '网络错误' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">API 设置</h1>
          <p className="text-gray-600 mb-8">配置交易所 API 凭证（加密存储）</p>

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

            {/* 已保存提示 */}
            {savedExists && (
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-4 py-2 text-sm text-green-700">
                <span>✓ 已保存 {exchange.toUpperCase()} 凭证（加密存储）</span>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="text-red-500 hover:text-red-700 text-xs ml-4"
                  data-testid="delete-credential-button"
                >
                  {deleting ? '删除中...' : '删除'}
                </button>
              </div>
            )}

            {/* API Key */}
            <div>
              <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-2">
                API Key
              </label>
              <div className="relative">
                <input
                  id="apiKey"
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={savedExists ? '输入新 API Key 以覆盖' : '输入 API Key'}
                  className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="api-key-input"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
                  tabIndex={-1}
                >
                  {showApiKey ? '隐藏' : '显示'}
                </button>
              </div>
            </div>

            {/* Secret */}
            <div>
              <label htmlFor="secret" className="block text-sm font-medium text-gray-700 mb-2">
                Secret
              </label>
              <div className="relative">
                <input
                  id="secret"
                  type={showSecret ? 'text' : 'password'}
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder={savedExists ? '输入新 Secret 以覆盖' : '输入 Secret'}
                  className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="secret-input"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
                  tabIndex={-1}
                >
                  {showSecret ? '隐藏' : '显示'}
                </button>
              </div>
            </div>

            {/* Passphrase - 仅 OKX 需要 */}
            {exchange === 'okx' && (
              <div>
                <label htmlFor="passphrase" className="block text-sm font-medium text-gray-700 mb-2">
                  Passphrase <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="passphrase"
                    type={showPassphrase ? 'text' : 'password'}
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder={savedExists ? '输入新 Passphrase 以覆盖' : '创建 API 时设置的 Passphrase'}
                    className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    data-testid="passphrase-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassphrase(!showPassphrase)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
                    tabIndex={-1}
                  >
                    {showPassphrase ? '隐藏' : '显示'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  在 OKX 创建 API 时设置的 Passphrase，用于验证 API 访问
                </p>
              </div>
            )}

            {/* 操作按钮 */}
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                data-testid="save-credential-button"
              >
                {saving ? '保存中...' : '💾 保存凭证'}
              </button>
              <button
                onClick={handleTestConnection}
                disabled={testing}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                data-testid="test-connection-button"
              >
                {testing ? '测试中...' : '🔌 测试连接'}
              </button>
            </div>

            {/* 状态消息 */}
            {statusMsg && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  statusMsg.type === 'success'
                    ? 'bg-green-50 border border-green-200 text-green-800'
                    : 'bg-red-50 border border-red-200 text-red-800'
                }`}
                data-testid="status-message"
              >
                {statusMsg.text}
              </div>
            )}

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
                <p className={`font-medium ${testResult.success ? 'text-green-800' : 'text-red-800'}`}>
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

            {/* 安全说明 */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs text-gray-500 space-y-1">
              <p>🔒 凭证使用 AES-256-GCM 加密后存储，服务器不保存明文</p>
              <p>⚠️ 建议在交易所只开启「交易」权限，禁用「提现」权限</p>
              <p>⚠️ 建议在交易所设置 IP 白名单，限制 API 使用范围</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

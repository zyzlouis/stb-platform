'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useAuth } from '@/lib/useAuth';

interface DailyGMVData {
  date: string;
  cumulativeGMV: number;
  count: number;
}

interface MetricsSummary {
  totalGMV: number;
  tradeCount: number;
  totalSaved: number;
  rollbackCount: number;
  successRate: number;
}

export default function AdminPage() {
  // 登录检查
  useAuth();

  const [gmvData, setGmvData] = useState<DailyGMVData[]>([]);
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 模拟数据加载（实际应该从后端 API 获取）
    const loadData = async () => {
      setLoading(true);

      // 生成模拟的累计 GMV 数据
      const mockData: DailyGMVData[] = [];
      const now = Date.now();
      let cumulative = 0;

      for (let i = 29; i >= 0; i--) {
        const date = new Date(now - i * 24 * 60 * 60 * 1000);
        const dateStr = date.toISOString().split('T')[0];
        const dailyGMV = 500 + Math.random() * 2000; // 每天 500-2500 USDT
        cumulative += dailyGMV;

        mockData.push({
          date: dateStr,
          cumulativeGMV: Math.round(cumulative),
          count: Math.floor(Math.random() * 5) + 1,
        });
      }

      setGmvData(mockData);

      // 模拟指标汇总数据
      setMetrics({
        totalGMV: Math.round(cumulative),
        tradeCount: mockData.reduce((sum, d) => sum + d.count, 0),
        totalSaved: Math.round(cumulative * 0.02), // 假设挽回 2%
        rollbackCount: Math.floor(mockData.length * 0.2), // 20% 回滚率
        successRate: 20,
      });

      setLoading(false);
    };

    loadData();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* 导航 */}
        <div className="mb-6">
          <Link
            href="/"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← 返回首页
          </Link>
        </div>

        {/* 页面标题 */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">管理后台</h1>
          <p className="text-gray-600">业务指标和数据分析</p>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <p className="text-gray-600">加载中...</p>
          </div>
        ) : (
          <>
            {/* 指标卡片 */}
            {metrics && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <div className="bg-white rounded-lg shadow-lg p-6" data-testid="metric-total-gmv">
                  <p className="text-sm text-gray-600 mb-1">累计 GMV</p>
                  <p className="text-3xl font-bold text-blue-600">
                    {formatCurrency(metrics.totalGMV)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {metrics.tradeCount} 笔交易
                  </p>
                </div>

                <div className="bg-white rounded-lg shadow-lg p-6" data-testid="metric-saved-capital">
                  <p className="text-sm text-gray-600 mb-1">累计挽回本金</p>
                  <p className="text-3xl font-bold text-green-600">
                    {formatCurrency(metrics.totalSaved)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {metrics.rollbackCount} 次风控回滚
                  </p>
                </div>

                <div className="bg-white rounded-lg shadow-lg p-6" data-testid="metric-success-rate">
                  <p className="text-sm text-gray-600 mb-1">风控成功率</p>
                  <p className="text-3xl font-bold text-purple-600">
                    {metrics.successRate.toFixed(1)}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    保护用户资金
                  </p>
                </div>

                <div className="bg-white rounded-lg shadow-lg p-6" data-testid="metric-avg-trade">
                  <p className="text-sm text-gray-600 mb-1">平均交易额</p>
                  <p className="text-3xl font-bold text-orange-600">
                    {formatCurrency(metrics.totalGMV / metrics.tradeCount)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    每笔交易
                  </p>
                </div>
              </div>
            )}

            {/* GMV 趋势图 */}
            <div className="bg-white rounded-lg shadow-lg p-8" data-testid="gmv-chart">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                累计 GMV 趋势（过去 30 天）
              </h2>

              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={gmvData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatDate}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(Number(value || 0)), '累计 GMV']}
                    labelFormatter={(label) => `日期: ${label}`}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="cumulativeGMV"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="累计 GMV"
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>

              <div className="mt-6 text-sm text-gray-600">
                <p>
                  <span className="font-medium">说明：</span>
                  累计 GMV（Gross Merchandise Volume）表示平台累计交易量，
                  反映平台的交易规模和增长趋势。
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

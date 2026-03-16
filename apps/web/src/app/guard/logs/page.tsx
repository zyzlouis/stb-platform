'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';

interface GuardLog {
  id: string;
  scanTime: string;
  totalPositions: number;
  protectedPositions: number;
  unprotectedPositions: number;
  stopLossCreated: number;
  stopLossFailed: number;
}

// 模拟数据
const mockLogs: GuardLog[] = [
  {
    id: '1',
    scanTime: '2026-03-07 16:30:00',
    totalPositions: 3,
    protectedPositions: 2,
    unprotectedPositions: 1,
    stopLossCreated: 1,
    stopLossFailed: 0,
  },
  {
    id: '2',
    scanTime: '2026-03-07 16:25:00',
    totalPositions: 3,
    protectedPositions: 3,
    unprotectedPositions: 0,
    stopLossCreated: 0,
    stopLossFailed: 0,
  },
  {
    id: '3',
    scanTime: '2026-03-07 16:20:00',
    totalPositions: 2,
    protectedPositions: 1,
    unprotectedPositions: 1,
    stopLossCreated: 1,
    stopLossFailed: 0,
  },
  {
    id: '4',
    scanTime: '2026-03-07 16:15:00',
    totalPositions: 2,
    protectedPositions: 0,
    unprotectedPositions: 2,
    stopLossCreated: 1,
    stopLossFailed: 1,
  },
];

export default function GuardLogsPage() {
  // 登录检查
  useAuth();

  const [logs] = useState<GuardLog[]>(mockLogs);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* 头部 */}
        <div className="mb-8">
          <Link href="/guard" className="text-blue-600 hover:text-blue-700 mb-4 inline-block">
            ← 返回配置
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">监护日志</h1>
          <p className="text-gray-600 mt-2">查看最近 30 天的监护操作记录</p>
        </div>

        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow p-6">
            <div className="text-gray-600 text-sm mb-1">总扫描次数</div>
            <div className="text-3xl font-bold text-gray-900">{logs.length}</div>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <div className="text-gray-600 text-sm mb-1">发现无保护持仓</div>
            <div className="text-3xl font-bold text-orange-600">
              {logs.reduce((sum, log) => sum + log.unprotectedPositions, 0)}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <div className="text-gray-600 text-sm mb-1">成功挂单</div>
            <div className="text-3xl font-bold text-green-600">
              {logs.reduce((sum, log) => sum + log.stopLossCreated, 0)}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <div className="text-gray-600 text-sm mb-1">挂单失败</div>
            <div className="text-3xl font-bold text-red-600">
              {logs.reduce((sum, log) => sum + log.stopLossFailed, 0)}
            </div>
          </div>
        </div>

        {/* 日志列表 */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    扫描时间
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    总持仓
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    有保护
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    无保护
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    成功挂单
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    失败挂单
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    状态
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {log.scanTime}
                    </td>
                    <td className="px-6 py-4 text-sm text-center text-gray-900">
                      {log.totalPositions}
                    </td>
                    <td className="px-6 py-4 text-sm text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {log.protectedPositions}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-center">
                      {log.unprotectedPositions > 0 ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          {log.unprotectedPositions}
                        </span>
                      ) : (
                        <span className="text-gray-400">0</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-center">
                      {log.stopLossCreated > 0 ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {log.stopLossCreated}
                        </span>
                      ) : (
                        <span className="text-gray-400">0</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-center">
                      {log.stopLossFailed > 0 ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          {log.stopLossFailed}
                        </span>
                      ) : (
                        <span className="text-gray-400">0</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-center">
                      {log.stopLossFailed > 0 ? (
                        <span className="text-red-600 font-medium">部分失败</span>
                      ) : log.stopLossCreated > 0 ? (
                        <span className="text-green-600 font-medium">已处理</span>
                      ) : (
                        <span className="text-gray-600">正常</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 空状态 */}
          {logs.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 text-lg mb-2">暂无监护日志</div>
              <div className="text-gray-500 text-sm">启用监护后将显示扫描记录</div>
            </div>
          )}
        </div>

        {/* 说明 */}
        <div className="mt-6 bg-blue-50 rounded-xl p-4">
          <p className="text-blue-800 text-sm">
            💡 提示：日志保留最近 30 天的记录。如需查看详细信息，请点击对应的日志行。
          </p>
        </div>
      </div>
    </div>
  );
}

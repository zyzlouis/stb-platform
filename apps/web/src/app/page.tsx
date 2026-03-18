'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getUser, removeToken, isAuthenticated } from '@/lib/auth';
import { useAuth } from '@/lib/useAuth';

export default function Home() {
  // 登录检查 - 未登录时自动重定向到登录页
  useAuth();

  const [savedCapital, setSavedCapital] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);

  useEffect(() => {
    setIsLoggedIn(isAuthenticated());
    setUser(getUser());
  }, []);

  const handleLogout = () => {
    removeToken();
    setIsLoggedIn(false);
    setUser(null);
    window.location.href = '/login';
  };

  useEffect(() => {
    // 模拟累计挽回本金数据（实际应该从后端 API 获取）
    // 假设累计挽回 50,000 USDT
    const targetAmount = 50000;
    let current = 0;
    const increment = targetAmount / 50; // 50 步动画

    const timer = setInterval(() => {
      current += increment;
      if (current >= targetAmount) {
        current = targetAmount;
        clearInterval(timer);
      }
      setSavedCapital(Math.floor(current));
    }, 30);

    return () => clearInterval(timer);
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center">
        {/* 战绩跑马灯 */}
        {isVisible && (
          <div
            className="mb-8 bg-gradient-to-r from-green-500 to-emerald-600 text-white py-4 px-8 rounded-full shadow-lg animate-pulse"
            data-testid="achievement-banner"
          >
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">🎉</span>
              <div>
                <p className="text-sm font-medium">累计为用户挽回本金</p>
                <p className="text-3xl font-bold" data-testid="saved-amount">
                  {formatCurrency(savedCapital)}
                </p>
              </div>
              <span className="text-2xl">🎉</span>
            </div>
            <button
              onClick={() => setIsVisible(false)}
              className="absolute top-2 right-2 text-white hover:text-gray-200 text-sm"
              aria-label="关闭"
            >
              ✕
            </button>
          </div>
        )}

        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          STB 智慧管家
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          交易自动化平台 - 开仓即风控
        </p>
        <div className="flex gap-4 justify-center mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">止损保护</h2>
            <p className="text-gray-600">入场价 × 0.98</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">移动止盈</h2>
            <p className="text-gray-600">峰值回撤 -2%</p>
          </div>
        </div>
        <div className="flex gap-4 justify-center">
          <Link
            href="/settings"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
          >
            API 设置
          </Link>
          <Link
            href="/trade"
            className="inline-block bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
          >
            开始交易
          </Link>
          <Link
            href="/positions"
            className="inline-block bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
          >
            持仓看板
          </Link>
          <Link
            href="/guard"
            className="inline-block bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
          >
            智能监护
          </Link>
          <Link
            href="/grid"
            className="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
          >
            网格交易
          </Link>
        </div>
        <div className="mt-4 flex justify-center items-center gap-4">
          {isLoggedIn ? (
            <>
              <span className="text-sm text-gray-600">
                欢迎, <span className="font-medium text-gray-900">{user?.email}</span>
              </span>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-800 text-sm font-medium"
              >
                退出登录
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-gray-600 hover:text-gray-800 text-sm font-medium"
              >
                登录
              </Link>
              <Link
                href="/register"
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                注册
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  )
}

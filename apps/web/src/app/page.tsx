import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center">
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
        </div>
        <div className="mt-4">
          <Link
            href="/admin"
            className="inline-block text-gray-600 hover:text-gray-800 text-sm font-medium"
          >
            管理后台 →
          </Link>
        </div>
      </div>
    </main>
  )
}

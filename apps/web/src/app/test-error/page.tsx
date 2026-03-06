'use client';

export default function ErrorTestPage() {
  const triggerError = () => {
    throw new Error('前端 Sentry 测试错误');
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Sentry 错误测试
        </h1>
        <p className="text-gray-600 mb-8">
          点击按钮触发一个测试错误，验证 Sentry 是否正常工作
        </p>
        <button
          onClick={triggerError}
          className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
        >
          触发测试错误
        </button>
      </div>
    </main>
  );
}

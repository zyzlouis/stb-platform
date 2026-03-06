# Sentry 配置说明

## 环境变量

需要在 `.env` 文件中配置以下环境变量：

### 后端 (apps/api/.env)
```bash
# Sentry DSN（从 Sentry 项目设置中获取）
SENTRY_DSN=https://your-dsn@sentry.io/your-project-id
```

### 前端 (apps/web/.env.local)
```bash
# Sentry DSN（公开的，可以暴露在客户端）
NEXT_PUBLIC_SENTRY_DSN=https://your-dsn@sentry.io/your-project-id

# Sentry 组织和项目（用于上传 source maps）
SENTRY_ORG=your-org-slug
SENTRY_PROJECT=your-project-slug

# Sentry Auth Token（用于上传 source maps，保密）
SENTRY_AUTH_TOKEN=your-auth-token
```

## 获取 Sentry DSN

1. 访问 https://sentry.io/
2. 创建或选择一个项目
3. 进入 Settings > Projects > [Your Project] > Client Keys (DSN)
4. 复制 DSN

## 测试 Sentry

### 后端测试
```bash
# 启动后端服务
cd apps/api
pnpm dev

# 访问测试端点（仅开发环境）
curl http://localhost:4000/debug-sentry
```

### 前端测试
```bash
# 启动前端服务
cd apps/web
pnpm dev

# 访问测试页面
open http://localhost:3000/test-error
# 点击"触发测试错误"按钮
```

## 验证

1. 触发错误后，等待几秒钟
2. 登录 Sentry 控制台
3. 查看 Issues 页面，应该能看到新的错误报告

## 注意事项

- 如果未配置 `SENTRY_DSN`，Sentry 将不会初始化，但不会影响应用运行
- 生产环境建议设置较低的采样率（tracesSampleRate: 0.1）以节省配额
- Source maps 上传需要 `SENTRY_AUTH_TOKEN`，仅在生产构建时需要

# STB 智慧管家 (Smart Trade Butler)

**核心价值**："开仓即风控" — 自动止损 + 移动止盈

---

## 项目概述

STB 是一个针对加密货币交易新手的自动化交易工具，通过绑定交易所 API，实现全自动的移动止盈与止损保护。

**支持交易所**：Binance、OKX
**支持币种**：BTC/USDT、ETH/USDT（现货 + 合约）
**最小金额**：500 USDT

---

## 核心功能

### 1. 自动止损
开仓后立即在成交价 - 2% 处挂止损单，保护本金。

### 2. 保本触发
价格上涨 ≥ 2% 时，止损价自动更新为开仓均价，锁定本金无风险。

### 3. 移动止盈
价格继续上涨时，止损价跟随最高价 - 2%，锁定利润。

### 4. 风控回滚
开仓成功但挂单失败时，系统自动市价平仓，避免裸奔。

---

## 技术栈

- **前端**：Next.js 14 + TypeScript + Tailwind CSS + shadcn/ui
- **后端**：Fastify + TypeScript + Prisma + BullMQ
- **数据库**：PostgreSQL + Redis
- **交易所**：ccxt
- **测试**：Playwright + Jest
- **监控**：Sentry

---

## 项目结构

```
stb-platform/
├── apps/
│   ├── web/                 # Next.js 前端
│   └── api/                 # Fastify 后端
├── packages/
│   ├── shared/              # 共享类型
│   └── ccxt-wrapper/        # 交易所封装
├── tests/
│   └── e2e/                 # Playwright 测试
├── docs/                    # 项目文档
├── feature-list.json        # 功能清单
└── claude-progress.txt      # 开发进度
```

---

## 开发进度

查看 `claude-progress.txt` 了解最新进度。

---

## 文档

- [技术方案](docs/技术方案.md)
- [PRD](../proj/stb/产品/Trade智慧管家prd.md)
- [功能清单](feature-list.json)

---

## 开发方式

本项目使用 **coding-pm** skill 进行 AI 自动化开发。

通过 OpenClaw 发送指令：
```
/dev 开发 STB 项目的 [功能名称]
```

---

## License

MIT

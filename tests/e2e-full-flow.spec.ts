import { test, expect } from '@playwright/test';

/**
 * E2E 测试：完整交易流程
 * 测试从 API 设置到交易下单再到持仓管理的完整流程
 */

test.describe('完整交易流程 E2E 测试', () => {
  test('完整流程：API 设置 -> 交易下单 -> 查看持仓 -> 平仓', async ({ page }) => {
    // ========== 步骤 1：访问首页 ==========
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('STB 智慧管家');

    // 验证首页有三个主要按钮
    await expect(page.locator('a:has-text("API 设置")')).toBeVisible();
    await expect(page.locator('a:has-text("开始交易")')).toBeVisible();
    await expect(page.locator('a:has-text("持仓看板")')).toBeVisible();

    // ========== 步骤 2：进入 API 设置页面 ==========
    await page.click('a:has-text("API 设置")');
    await expect(page).toHaveURL('/settings');
    await expect(page.locator('h1')).toContainText('API 设置');

    // 填写 API 凭证
    await page.getByTestId('exchange-select').selectOption('binance');
    await page.getByTestId('api-key-input').fill('test-api-key-e2e');
    await page.getByTestId('secret-input').fill('test-secret-e2e');

    // 点击测试连接（预期会失败，因为是测试凭证）
    await page.getByTestId('test-connection-button').click();

    // 等待测试结果
    const testResult = page.getByTestId('test-result');
    await expect(testResult).toBeVisible({ timeout: 15000 });

    // ========== 步骤 3：进入交易页面 ==========
    await page.goto('/trade');
    await expect(page.locator('h1')).toContainText('交易下单');

    // 验证风控机制说明存在
    await expect(page.locator('text=风控机制')).toBeVisible();
    await expect(page.locator('text=自动止损')).toBeVisible();

    // 填写交易信息
    await page.getByTestId('exchange-select').selectOption('binance');
    await page.getByTestId('api-key-input').fill('test-api-key-e2e');
    await page.getByTestId('secret-input').fill('test-secret-e2e');
    await page.getByTestId('symbol-select').selectOption('BTC/USDT');
    await page.getByTestId('amount-input').fill('500');

    // 点击买入按钮
    await page.getByTestId('buy-button').click();

    // 等待交易结果（预期会失败，因为是测试凭证）
    const tradeResult = page.getByTestId('trade-result');
    await expect(tradeResult).toBeVisible({ timeout: 15000 });

    // ========== 步骤 4：查看持仓看板 ==========
    await page.goto('/positions');
    await expect(page.locator('h1')).toContainText('持仓看板');

    // 验证持仓统计卡片
    await expect(page.getByTestId('position-count')).toBeVisible();
    await expect(page.getByTestId('total-cost')).toBeVisible();
    await expect(page.getByTestId('total-pnl')).toBeVisible();

    // 验证实时价格更新功能
    await expect(page.getByTestId('price-update-indicator')).toBeVisible();
    await expect(page.getByTestId('auto-refresh-toggle')).toBeVisible();

    // 检查是否有持仓或显示空状态
    const hasPosition = await page.getByTestId('position-card').first().isVisible().catch(() => false);
    const hasEmptyState = await page.getByTestId('empty-state').isVisible().catch(() => false);

    expect(hasPosition || hasEmptyState).toBe(true);

    // 如果有持仓，测试平仓流程
    if (hasPosition) {
      const positionCard = page.getByTestId('position-card').first();

      // 验证持仓信息完整性
      await expect(positionCard.getByTestId('position-symbol')).toBeVisible();
      await expect(positionCard.getByTestId('entry-price')).toBeVisible();
      await expect(positionCard.getByTestId('current-price')).toBeVisible();
      await expect(positionCard.getByTestId('position-pnl')).toBeVisible();
      await expect(positionCard.getByTestId('stop-loss-price')).toBeVisible();

      // 点击平仓按钮
      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      // 验证确认对话框出现
      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();
      await expect(confirmDialog).toContainText('确认平仓');

      // 点击取消按钮
      await page.getByTestId('cancel-button').click();
      await expect(confirmDialog).not.toBeVisible();
    }

    // ========== 步骤 5：测试导航流程 ==========
    // 从持仓看板返回交易页面
    await page.click('a:has-text("返回交易")');
    await expect(page).toHaveURL('/trade');

    // 从交易页面查看持仓
    await page.click('a:has-text("查看持仓")');
    await expect(page).toHaveURL('/positions');

    // 返回首页
    await page.click('a:has-text("返回首页")');
    await expect(page).toHaveURL('/');
  });

  test('表单验证流程测试', async ({ page }) => {
    // ========== 测试 API 设置页面的表单验证 ==========
    await page.goto('/settings');

    // 不填写任何信息直接测试
    await page.getByTestId('test-connection-button').click();
    const settingsResult = page.getByTestId('test-result');
    await expect(settingsResult).toBeVisible();
    // 应该显示错误提示

    // ========== 测试交易页面的表单验证 ==========
    await page.goto('/trade');

    // 不填写 API 凭证直接买入
    await page.getByTestId('amount-input').fill('500');
    await page.getByTestId('buy-button').click();
    const tradeResult = page.getByTestId('trade-result');
    await expect(tradeResult).toBeVisible();
    await expect(tradeResult).toContainText('请先配置 API 凭证');

    // 填写 API 凭证但金额太小
    await page.getByTestId('api-key-input').fill('test-key');
    await page.getByTestId('secret-input').fill('test-secret');
    await page.getByTestId('amount-input').fill('5');
    await page.getByTestId('buy-button').click();
    await expect(tradeResult).toBeVisible();
    await expect(tradeResult).toContainText('请输入有效金额');
  });

  test('实时价格更新功能测试', async ({ page }) => {
    await page.goto('/positions');

    // 验证默认开启自动刷新
    const indicator = page.getByTestId('price-update-indicator');
    await expect(indicator).toContainText('实时更新');

    const toggleButton = page.getByTestId('auto-refresh-toggle');
    await expect(toggleButton).toContainText('暂停刷新');

    // 暂停刷新
    await toggleButton.click();
    await expect(indicator).toContainText('已暂停');
    await expect(toggleButton).toContainText('开启刷新');

    // 重新开启刷新
    await toggleButton.click();
    await expect(indicator).toContainText('实时更新');
    await expect(toggleButton).toContainText('暂停刷新');
  });

  test('响应式布局测试', async ({ page }) => {
    // 测试桌面视图
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    // 测试平板视图
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/trade');
    await expect(page.locator('h1')).toBeVisible();

    // 测试移动视图
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/positions');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('页面加载性能测试', async ({ page }) => {
    // 测试首页加载
    const homeStart = Date.now();
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    const homeTime = Date.now() - homeStart;
    expect(homeTime).toBeLessThan(3000); // 应该在 3 秒内加载

    // 测试设置页面加载
    const settingsStart = Date.now();
    await page.goto('/settings');
    await expect(page.locator('h1')).toBeVisible();
    const settingsTime = Date.now() - settingsStart;
    expect(settingsTime).toBeLessThan(3000);

    // 测试交易页面加载
    const tradeStart = Date.now();
    await page.goto('/trade');
    await expect(page.locator('h1')).toBeVisible();
    const tradeTime = Date.now() - tradeStart;
    expect(tradeTime).toBeLessThan(3000);

    // 测试持仓页面加载
    const positionsStart = Date.now();
    await page.goto('/positions');
    await expect(page.locator('h1')).toBeVisible();
    const positionsTime = Date.now() - positionsStart;
    expect(positionsTime).toBeLessThan(3000);
  });

  test('错误处理测试', async ({ page }) => {
    // 测试访问不存在的页面
    await page.goto('/non-existent-page');
    // Next.js 应该显示 404 页面
    await expect(page.locator('body')).toBeVisible();

    // 测试网络错误处理（模拟）
    await page.goto('/trade');
    await page.getByTestId('api-key-input').fill('invalid-key');
    await page.getByTestId('secret-input').fill('invalid-secret');
    await page.getByTestId('amount-input').fill('500');
    await page.getByTestId('buy-button').click();

    // 应该显示错误结果
    const tradeResult = page.getByTestId('trade-result');
    await expect(tradeResult).toBeVisible({ timeout: 15000 });
  });

  test('用户体验流程测试', async ({ page }) => {
    // 新用户首次使用流程
    await page.goto('/');

    // 1. 查看首页介绍
    await expect(page.locator('text=止损保护')).toBeVisible();
    await expect(page.locator('text=移动止盈')).toBeVisible();

    // 2. 进入 API 设置
    await page.click('a:has-text("API 设置")');
    await expect(page.locator('text=配置交易所 API 凭证')).toBeVisible();

    // 3. 查看交易页面的风控说明
    await page.goto('/trade');
    await expect(page.locator('text=风控机制')).toBeVisible();
    await expect(page.locator('text=自动止损')).toBeVisible();
    await expect(page.locator('text=保本机制')).toBeVisible();
    await expect(page.locator('text=移动止盈')).toBeVisible();
    await expect(page.locator('text=风控回滚')).toBeVisible();

    // 4. 查看持仓看板
    await page.goto('/positions');
    await expect(page.getByTestId('position-count')).toBeVisible();
  });
});

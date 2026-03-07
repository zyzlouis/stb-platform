import { test, expect } from '@playwright/test';

test.describe('智能监护功能', () => {
  test('应该能够访问监护配置页面', async ({ page }) => {
    await page.goto('/guard');
    
    // 验证页面标题
    await expect(page.locator('h1')).toContainText('智能监护配置');
    
    // 验证页面描述
    await expect(page.getByText('自动扫描合约持仓')).toBeVisible();
  });

  test('应该能够切换启用开关', async ({ page }) => {
    await page.goto('/guard');
    
    const toggle = page.getByTestId('guard-enable-toggle');
    await expect(toggle).toBeVisible();
    
    // 默认应该是禁用状态（灰色）
    await expect(toggle).toHaveClass(/bg-gray-300/);
    
    // 点击切换
    await toggle.click();
    
    // 应该变成启用状态（绿色）
    await expect(toggle).toHaveClass(/bg-green-500/);
    
    // 再次点击切换回来
    await toggle.click();
    await expect(toggle).toHaveClass(/bg-gray-300/);
  });

  test('应该能够调整止损百分比', async ({ page }) => {
    await page.goto('/guard');
    
    const input = page.getByTestId('stop-loss-percentage-input');
    
    // 验证默认值是 2%
    await expect(input).toHaveValue('2');
    
    // 通过输入框修改
    await input.fill('5');
    await expect(input).toHaveValue('5');
    
    // 验证说明文字更新
    await expect(page.getByText(/开仓价 × \(1 - 5%\)/)).toBeVisible();
  });

  test('应该能够选择扫描频率', async ({ page }) => {
    await page.goto('/guard');
    
    const select = page.getByTestId('scan-interval-select');
    
    // 验证默认值是 5 分钟
    await expect(select).toHaveValue('5');
    
    // 修改为 10 分钟
    await select.selectOption('10');
    await expect(select).toHaveValue('10');
  });

  test('应该能够选择和取消选择币种', async ({ page }) => {
    await page.goto('/guard');
    
    // BTC 默认应该是选中的
    const btcButton = page.getByTestId('symbol-BTC/USDT:USDT');
    await expect(btcButton).toHaveClass(/border-blue-500/);
    await expect(btcButton).toContainText('✓');
    
    // 点击取消选择
    await btcButton.click();
    await expect(btcButton).toHaveClass(/border-gray-200/);
    await expect(btcButton).not.toContainText('✓');
    
    // 再次点击选中
    await btcButton.click();
    await expect(btcButton).toHaveClass(/border-blue-500/);
    await expect(btcButton).toContainText('✓');
  });

  test('应该能够保存配置', async ({ page }) => {
    await page.goto('/guard');
    
    // 修改配置
    await page.getByTestId('guard-enable-toggle').click();
    await page.getByTestId('stop-loss-percentage-input').fill('3');
    await page.getByTestId('scan-interval-select').selectOption('10');
    
    // 点击保存
    const saveButton = page.getByTestId('save-config-button');
    await saveButton.click();
    
    // 验证按钮状态变化
    await expect(saveButton).toContainText('保存中...');
    await expect(saveButton).toBeDisabled();
    
    // 等待保存完成
    await expect(page.getByText('配置保存成功')).toBeVisible({ timeout: 2000 });
  });

  test('应该能够导航到日志页面', async ({ page }) => {
    await page.goto('/guard');
    
    // 点击查看日志按钮
    await page.getByRole('link', { name: '查看日志' }).click();
    
    // 验证跳转到日志页面
    await expect(page).toHaveURL('/guard/logs');
    await expect(page.locator('h1')).toContainText('监护日志');
  });

  test('应该能够查看监护日志', async ({ page }) => {
    await page.goto('/guard/logs');
    
    // 验证页面标题
    await expect(page.locator('h1')).toContainText('监护日志');
    
    // 验证统计卡片
    await expect(page.getByText('总扫描次数')).toBeVisible();
    await expect(page.getByText('发现无保护持仓')).toBeVisible();
    await expect(page.getByText('成功挂单')).toBeVisible();
    await expect(page.getByText('挂单失败')).toBeVisible();
    
    // 验证表格表头
    await expect(page.getByRole('columnheader', { name: '扫描时间' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: '总持仓' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: '有保护' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: '无保护' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: '成功挂单' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: '失败挂单' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: '状态' })).toBeVisible();
  });

  test('应该能够从日志页面返回配置页面', async ({ page }) => {
    await page.goto('/guard/logs');
    
    // 点击返回配置链接
    await page.getByRole('link', { name: '← 返回配置' }).click();
    
    // 验证跳转回配置页面
    await expect(page).toHaveURL('/guard');
    await expect(page.locator('h1')).toContainText('智能监护配置');
  });

  test('应该能够从首页访问监护功能', async ({ page }) => {
    await page.goto('/');
    
    // 点击智能监护按钮
    await page.getByRole('link', { name: '智能监护' }).click();
    
    // 验证跳转到监护配置页面
    await expect(page).toHaveURL('/guard');
    await expect(page.locator('h1')).toContainText('智能监护配置');
  });

  test('应该显示工作原理说明', async ({ page }) => {
    await page.goto('/guard');
    
    // 验证工作原理说明卡片
    await expect(page.getByText('工作原理')).toBeVisible();
    await expect(page.getByText('系统按设定频率扫描您的合约持仓')).toBeVisible();
    await expect(page.getByText('识别没有止损单保护的持仓')).toBeVisible();
    await expect(page.getByText('自动为这些持仓挂上止损单')).toBeVisible();
    await expect(page.getByText('记录所有操作日志供您查看')).toBeVisible();
  });

  test('页面应该是响应式的', async ({ page }) => {
    // 测试桌面视图
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/guard');
    await expect(page.locator('h1')).toBeVisible();
    
    // 测试平板视图
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('h1')).toBeVisible();
    
    // 测试移动视图
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('h1')).toBeVisible();
  });
});

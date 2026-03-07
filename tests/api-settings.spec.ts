import { test, expect } from '@playwright/test';

/**
 * API 设置页面 E2E 测试
 * 验证用户可以输入和测试 API Key
 */

test.describe('API 设置页面', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/settings');
  });

  test('应该显示页面标题和表单元素', async ({ page }) => {
    // 验证页面标题
    await expect(page.locator('h1')).toContainText('API 设置');

    // 验证表单元素存在
    await expect(page.getByTestId('exchange-select')).toBeVisible();
    await expect(page.getByTestId('api-key-input')).toBeVisible();
    await expect(page.getByTestId('secret-input')).toBeVisible();
    await expect(page.getByTestId('test-connection-button')).toBeVisible();
  });

  test('应该能够选择交易所', async ({ page }) => {
    const exchangeSelect = page.getByTestId('exchange-select');

    // 默认选中 Binance
    await expect(exchangeSelect).toHaveValue('binance');

    // 切换到 OKX
    await exchangeSelect.selectOption('okx');
    await expect(exchangeSelect).toHaveValue('okx');

    // 切换回 Binance
    await exchangeSelect.selectOption('binance');
    await expect(exchangeSelect).toHaveValue('binance');
  });

  test('应该能够输入 API Key 和 Secret', async ({ page }) => {
    const apiKeyInput = page.getByTestId('api-key-input');
    const secretInput = page.getByTestId('secret-input');

    // 输入 API Key
    await apiKeyInput.fill('test-api-key-123');
    await expect(apiKeyInput).toHaveValue('test-api-key-123');

    // 输入 Secret
    await secretInput.fill('test-secret-456');
    await expect(secretInput).toHaveValue('test-secret-456');
  });

  test('空表单提交应该显示错误提示', async ({ page }) => {
    const testButton = page.getByTestId('test-connection-button');

    // 点击测试按钮（不输入任何内容）
    await testButton.click();

    // 等待测试结果出现
    const testResult = page.getByTestId('test-result');
    await expect(testResult).toBeVisible();

    // 验证错误消息
    await expect(testResult).toContainText('请输入 API Key 和 Secret');
  });

  test('无效的 API 凭证应该显示连接失败', async ({ page }) => {
    const apiKeyInput = page.getByTestId('api-key-input');
    const secretInput = page.getByTestId('secret-input');
    const testButton = page.getByTestId('test-connection-button');

    // 输入无效的凭证
    await apiKeyInput.fill('invalid-api-key');
    await secretInput.fill('invalid-secret');

    // 点击测试按钮
    await testButton.click();

    // 等待测试结果出现（最多 15 秒）
    const testResult = page.getByTestId('test-result');
    await expect(testResult).toBeVisible({ timeout: 15000 });

    // 验证显示失败消息
    await expect(testResult).toContainText('✗');
  });

  test('测试按钮在测试期间应该禁用', async ({ page }) => {
    const apiKeyInput = page.getByTestId('api-key-input');
    const secretInput = page.getByTestId('secret-input');
    const testButton = page.getByTestId('test-connection-button');

    // 输入凭证
    await apiKeyInput.fill('test-key');
    await secretInput.fill('test-secret');

    // 点击测试按钮
    await testButton.click();

    // 验证按钮在测试期间被禁用
    await expect(testButton).toBeDisabled();
    await expect(testButton).toContainText('测试中...');

    // 等待测试完成
    await expect(page.getByTestId('test-result')).toBeVisible({ timeout: 15000 });

    // 验证按钮恢复可用
    await expect(testButton).toBeEnabled();
    await expect(testButton).toContainText('测试连接');
  });

  test('Secret 输入框应该是密码类型', async ({ page }) => {
    const secretInput = page.getByTestId('secret-input');

    // 验证输入框类型为 password
    await expect(secretInput).toHaveAttribute('type', 'password');
  });

  test('页面应该有正确的样式和布局', async ({ page }) => {
    // 验证主容器存在
    const mainContainer = page.locator('main');
    await expect(mainContainer).toBeVisible();

    // 验证白色卡片容器存在
    const card = page.locator('.bg-white.rounded-lg.shadow-lg');
    await expect(card).toBeVisible();

    // 验证测试按钮有正确的样式类
    const testButton = page.getByTestId('test-connection-button');
    await expect(testButton).toHaveClass(/bg-blue-600/);
  });
});

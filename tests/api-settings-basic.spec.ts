import { test, expect } from '@playwright/test';

/**
 * API 设置页面基础测试
 * 验证页面基本功能
 */

test.describe('API 设置页面基础功能', () => {
  test('应该能够访问设置页面并显示表单', async ({ page }) => {
    await page.goto('/settings');

    // 验证页面标题
    await expect(page.locator('h1')).toContainText('API 设置');

    // 验证表单元素存在
    await expect(page.getByTestId('exchange-select')).toBeVisible();
    await expect(page.getByTestId('api-key-input')).toBeVisible();
    await expect(page.getByTestId('secret-input')).toBeVisible();
    await expect(page.getByTestId('test-connection-button')).toBeVisible();
  });

  test('应该能够输入表单并显示验证错误', async ({ page }) => {
    await page.goto('/settings');

    const apiKeyInput = page.getByTestId('api-key-input');
    const secretInput = page.getByTestId('secret-input');
    const testButton = page.getByTestId('test-connection-button');

    // 输入测试数据
    await apiKeyInput.fill('test-key');
    await secretInput.fill('test-secret');

    // 验证输入值
    await expect(apiKeyInput).toHaveValue('test-key');
    await expect(secretInput).toHaveValue('test-secret');

    // 点击测试按钮
    await testButton.click();

    // 等待测试结果出现
    const testResult = page.getByTestId('test-result');
    await expect(testResult).toBeVisible({ timeout: 15000 });
  });
});

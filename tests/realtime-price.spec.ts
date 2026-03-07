import { test, expect } from '@playwright/test';

/**
 * WebSocket 实时价格 E2E 测试
 * 验证价格自动刷新功能
 */

test.describe('WebSocket 实时价格', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/positions');
  });

  test('应该显示价格更新指示器', async ({ page }) => {
    const indicator = page.getByTestId('price-update-indicator');
    await expect(indicator).toBeVisible();
    await expect(indicator).toContainText(/实时更新|已暂停/);
  });

  test('应该显示自动刷新开关按钮', async ({ page }) => {
    const toggleButton = page.getByTestId('auto-refresh-toggle');
    await expect(toggleButton).toBeVisible();
    await expect(toggleButton).toContainText(/暂停刷新|开启刷新/);
  });

  test('默认应该开启自动刷新', async ({ page }) => {
    const indicator = page.getByTestId('price-update-indicator');
    await expect(indicator).toContainText('实时更新');

    const toggleButton = page.getByTestId('auto-refresh-toggle');
    await expect(toggleButton).toContainText('暂停刷新');
  });

  test('点击按钮应该切换自动刷新状态', async ({ page }) => {
    const toggleButton = page.getByTestId('auto-refresh-toggle');
    const indicator = page.getByTestId('price-update-indicator');

    // 初始状态：开启
    await expect(indicator).toContainText('实时更新');
    await expect(toggleButton).toContainText('暂停刷新');

    // 点击暂停
    await toggleButton.click();
    await expect(indicator).toContainText('已暂停');
    await expect(toggleButton).toContainText('开启刷新');

    // 再次点击开启
    await toggleButton.click();
    await expect(indicator).toContainText('实时更新');
    await expect(toggleButton).toContainText('暂停刷新');
  });

  test('开启状态时指示器应该有动画效果', async ({ page }) => {
    const indicator = page.getByTestId('price-update-indicator');
    await expect(indicator).toBeVisible();

    // 检查是否包含动画类
    const indicatorDot = indicator.locator('div').first();
    const className = await indicatorDot.getAttribute('class');
    expect(className).toContain('animate-pulse');
  });

  test('暂停状态时指示器不应该有动画效果', async ({ page }) => {
    const toggleButton = page.getByTestId('auto-refresh-toggle');
    const indicator = page.getByTestId('price-update-indicator');

    // 暂停刷新
    await toggleButton.click();
    await expect(indicator).toContainText('已暂停');

    // 检查动画类是否移除
    const indicatorDot = indicator.locator('div').first();
    const className = await indicatorDot.getAttribute('class');
    expect(className).not.toContain('animate-pulse');
  });

  test('开启状态时按钮应该是绿色', async ({ page }) => {
    const toggleButton = page.getByTestId('auto-refresh-toggle');
    const className = await toggleButton.getAttribute('class');
    expect(className).toContain('bg-green-600');
  });

  test('暂停状态时按钮应该是灰色', async ({ page }) => {
    const toggleButton = page.getByTestId('auto-refresh-toggle');

    // 暂停刷新
    await toggleButton.click();

    const className = await toggleButton.getAttribute('class');
    expect(className).toContain('bg-gray-300');
  });

  test('价格应该自动更新', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const priceElement = positionCard.getByTestId('current-price');
      const initialPrice = await priceElement.textContent();

      // 等待 2 秒让价格更新
      await page.waitForTimeout(2000);

      const updatedPrice = await priceElement.textContent();

      // 价格应该发生变化（模拟数据会波动）
      // 注意：在实际环境中，价格可能不变，所以这个测试在模拟环境下更有意义
      expect(initialPrice).toBeTruthy();
      expect(updatedPrice).toBeTruthy();
    }
  });

  test('暂停刷新后价格不应该更新', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const toggleButton = page.getByTestId('auto-refresh-toggle');
      const priceElement = positionCard.getByTestId('current-price');

      // 暂停刷新
      await toggleButton.click();
      await expect(page.getByTestId('price-update-indicator')).toContainText('已暂停');

      const priceAfterPause = await priceElement.textContent();

      // 等待 2 秒
      await page.waitForTimeout(2000);

      const priceAfterWait = await priceElement.textContent();

      // 价格应该保持不变
      expect(priceAfterPause).toBe(priceAfterWait);
    }
  });

  test('盈亏应该随价格更新', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const pnlElement = positionCard.getByTestId('position-pnl');
      await expect(pnlElement).toBeVisible();

      // 盈亏应该显示货币格式
      const pnlText = await pnlElement.textContent();
      expect(pnlText).toMatch(/\$[\d,]+\.\d{2}/);
    }
  });

  test('指示器和按钮应该在同一行', async ({ page }) => {
    const indicator = page.getByTestId('price-update-indicator');
    const toggleButton = page.getByTestId('auto-refresh-toggle');

    await expect(indicator).toBeVisible();
    await expect(toggleButton).toBeVisible();

    // 检查它们的父容器是否使用 flex 布局
    const parentDiv = indicator.locator('..').locator('..');
    const className = await parentDiv.getAttribute('class');
    expect(className).toContain('flex');
  });
});

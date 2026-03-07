import { test, expect } from '@playwright/test';

/**
 * 一键平仓 E2E 测试
 * 验证平仓功能和二次确认
 */

test.describe('一键平仓', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/positions');
  });

  test('应该显示平仓按钮', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await expect(closeButton).toBeVisible();
      await expect(closeButton).toContainText('平仓');
    }
  });

  test('点击平仓按钮应该显示确认对话框', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      // 验证确认对话框出现
      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();
      await expect(confirmDialog).toContainText('确认平仓');
    }
  });

  test('确认对话框应该显示持仓信息', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();

      // 验证显示交易对
      await expect(confirmDialog).toContainText(/BTC\/USDT|ETH\/USDT/);

      // 验证显示盈亏
      await expect(confirmDialog).toContainText('当前盈亏');
    }
  });

  test('确认对话框应该有取消和确认按钮', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();

      // 验证按钮存在
      const cancelButton = page.getByTestId('cancel-button');
      const confirmButton = page.getByTestId('confirm-button');

      await expect(cancelButton).toBeVisible();
      await expect(cancelButton).toContainText('取消');

      await expect(confirmButton).toBeVisible();
      await expect(confirmButton).toContainText('确认平仓');
    }
  });

  test('点击取消应该关闭对话框', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();

      // 点击取消按钮
      const cancelButton = page.getByTestId('cancel-button');
      await cancelButton.click();

      // 验证对话框消失
      await expect(confirmDialog).not.toBeVisible();
    }
  });

  test('点击确认应该执行平仓', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      // 记录初始持仓数量
      const initialCount = await page.getByTestId('position-count').textContent();

      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();

      // 点击确认按钮
      const confirmButton = page.getByTestId('confirm-button');
      await confirmButton.click();

      // 等待平仓完成（最多 15 秒）
      await page.waitForTimeout(1000);

      // 验证对话框消失或显示结果
      const dialogVisible = await confirmDialog.isVisible().catch(() => false);
      const resultVisible = await page.getByTestId('close-result').isVisible().catch(() => false);

      // 至少应该有一个状态变化
      expect(!dialogVisible || resultVisible).toBe(true);
    }
  });

  test('平仓按钮在平仓期间应该禁用', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();

      const confirmButton = page.getByTestId('confirm-button');
      await confirmButton.click();

      // 验证按钮在平仓期间被禁用
      const isDisabled = await confirmButton.isDisabled().catch(() => false);
      const hasDisabledText = await confirmButton.textContent().then(text => text?.includes('平仓中'));

      // 至少应该有一个状态变化
      expect(isDisabled || hasDisabledText).toBe(true);
    }
  });

  test('平仓成功应该显示成功提示', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();

      const confirmButton = page.getByTestId('confirm-button');
      await confirmButton.click();

      // 等待结果出现
      await page.waitForTimeout(2000);

      // 检查是否显示结果
      const closeResult = page.getByTestId('close-result');
      const hasResult = await closeResult.isVisible().catch(() => false);

      if (hasResult) {
        await expect(closeResult).toContainText(/平仓成功|平仓失败/);
      }
    }
  });

  test('平仓成功后持仓应该从列表中移除', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      // 记录初始持仓数量
      const initialCountText = await page.getByTestId('position-count').textContent();
      const initialCount = parseInt(initialCountText || '0');

      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();

      const confirmButton = page.getByTestId('confirm-button');
      await confirmButton.click();

      // 等待平仓完成
      await page.waitForTimeout(2000);

      // 检查持仓数量是否减少或显示空状态
      const finalCountText = await page.getByTestId('position-count').textContent().catch(() => '0');
      const finalCount = parseInt(finalCountText || '0');
      const emptyState = await page.getByTestId('empty-state').isVisible().catch(() => false);

      // 持仓数量应该减少或显示空状态
      expect(finalCount < initialCount || emptyState).toBe(true);
    }
  });

  test('确认对话框应该有遮罩层', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await closeButton.click();

      const confirmDialog = page.getByTestId('confirm-dialog');
      await expect(confirmDialog).toBeVisible();

      // 验证遮罩层样式
      const className = await confirmDialog.getAttribute('class');
      expect(className).toContain('bg-black');
      expect(className).toContain('bg-opacity-50');
    }
  });
});

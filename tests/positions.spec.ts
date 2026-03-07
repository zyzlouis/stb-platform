import { test, expect } from '@playwright/test';

/**
 * 持仓看板 E2E 测试
 * 验证持仓信息显示
 */

test.describe('持仓看板', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/positions');
  });

  test('应该显示页面标题和导航', async ({ page }) => {
    // 验证页面标题
    await expect(page.locator('h1')).toContainText('持仓看板');

    // 验证导航链接
    await expect(page.locator('a:has-text("返回交易")')).toBeVisible();
    await expect(page.locator('a:has-text("返回首页")')).toBeVisible();
  });

  test('应该显示持仓统计卡片', async ({ page }) => {
    // 验证统计卡片存在
    await expect(page.getByTestId('position-count')).toBeVisible();
    await expect(page.getByTestId('total-cost')).toBeVisible();
    await expect(page.getByTestId('total-pnl')).toBeVisible();
  });

  test('无持仓时应该显示空状态', async ({ page }) => {
    // 在生产环境下，如果没有持仓应该显示空状态
    const emptyState = page.getByTestId('empty-state');
    const positionCard = page.getByTestId('position-card');

    // 检查是否显示空状态或持仓卡片
    const hasEmptyState = await emptyState.isVisible().catch(() => false);
    const hasPositions = await positionCard.first().isVisible().catch(() => false);

    // 至少应该显示其中一个
    expect(hasEmptyState || hasPositions).toBe(true);

    // 如果显示空状态，应该有"去交易"按钮
    if (hasEmptyState) {
      await expect(emptyState).toContainText('暂无持仓');
      await expect(page.locator('a:has-text("去交易")')).toBeVisible();
    }
  });

  test('持仓卡片应该显示完整信息', async ({ page }) => {
    // 检查是否有持仓卡片
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      // 验证基本信息
      await expect(positionCard.getByTestId('position-symbol')).toBeVisible();
      await expect(positionCard.getByTestId('position-status')).toBeVisible();
      await expect(positionCard.getByTestId('entry-price')).toBeVisible();
      await expect(positionCard.getByTestId('current-price')).toBeVisible();
      await expect(positionCard.getByTestId('position-amount')).toBeVisible();

      // 验证盈亏信息
      await expect(positionCard.getByTestId('position-pnl')).toBeVisible();
      await expect(positionCard.getByTestId('position-pnl-percent')).toBeVisible();

      // 验证止损信息
      await expect(positionCard.getByTestId('stop-loss-price')).toBeVisible();

      // 验证平仓按钮
      await expect(positionCard.getByTestId('close-position-button')).toBeVisible();
    }
  });

  test('持仓状态应该有正确的样式', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const statusBadge = positionCard.getByTestId('position-status');
      await expect(statusBadge).toBeVisible();

      // 状态徽章应该有背景色类
      const className = await statusBadge.getAttribute('class');
      expect(className).toMatch(/bg-(blue|green|purple|gray)-100/);
    }
  });

  test('盈亏应该有正确的颜色', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const pnlElement = positionCard.getByTestId('position-pnl');
      await expect(pnlElement).toBeVisible();

      // 盈亏应该有颜色类（绿色或红色）
      const className = await pnlElement.getAttribute('class');
      expect(className).toMatch(/text-(green|red)-600/);
    }
  });

  test('总盈亏应该有正确的颜色', async ({ page }) => {
    const totalPnl = page.getByTestId('total-pnl');
    await expect(totalPnl).toBeVisible();

    // 总盈亏应该有颜色类
    const className = await totalPnl.getAttribute('class');
    expect(className).toMatch(/text-(green|red)-600/);
  });

  test('持仓数量应该显示数字', async ({ page }) => {
    const positionCount = page.getByTestId('position-count');
    await expect(positionCount).toBeVisible();

    const text = await positionCount.textContent();
    expect(text).toMatch(/^\d+$/);
  });

  test('导航链接应该有正确的 href', async ({ page }) => {
    const tradeLink = page.locator('a:has-text("返回交易")');
    await expect(tradeLink).toHaveAttribute('href', '/trade');

    const homeLink = page.locator('a:has-text("返回首页")');
    await expect(homeLink).toHaveAttribute('href', '/');
  });

  test('平仓按钮应该可点击', async ({ page }) => {
    const positionCard = page.getByTestId('position-card').first();
    const hasPosition = await positionCard.isVisible().catch(() => false);

    if (hasPosition) {
      const closeButton = positionCard.getByTestId('close-position-button');
      await expect(closeButton).toBeEnabled();
      await expect(closeButton).toContainText('平仓');
    }
  });

  test('页面应该有正确的布局', async ({ page }) => {
    // 验证主容器存在
    const mainContainer = page.locator('main');
    await expect(mainContainer).toBeVisible();

    // 验证白色卡片容器存在
    const cards = page.locator('.bg-white.rounded-lg.shadow-lg');
    await expect(cards.first()).toBeVisible();
  });
});

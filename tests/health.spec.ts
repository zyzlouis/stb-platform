import { test, expect } from '@playwright/test';

test.describe('健康检查', () => {
  test('后端健康检查应该返回 200', async ({ request }) => {
    const response = await request.get('http://localhost:4000/health');
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data.status).toBe('ok');
    expect(data.timestamp).toBeDefined();
  });

  test('前端首页应该正常加载', async ({ page }) => {
    await page.goto('/');

    // 检查页面标题
    await expect(page).toHaveTitle(/STB 智慧管家/);

    // 检查关键元素
    await expect(page.getByText('STB 智慧管家')).toBeVisible();
    await expect(page.getByText('交易自动化平台')).toBeVisible();
    await expect(page.getByText('止损保护')).toBeVisible();
    await expect(page.getByText('移动止盈')).toBeVisible();
  });
});

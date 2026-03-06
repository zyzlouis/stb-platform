import { test as base, expect } from '@playwright/test';

/**
 * 测试辅助函数
 */

// 扩展 test fixture
export const test = base.extend({
  // 自动登录的 fixture（后续实现）
  authenticatedPage: async ({ page }, use) => {
    // TODO: 实现自动登录逻辑
    await use(page);
  },
});

export { expect };

/**
 * 等待 API 响应
 */
export async function waitForApiResponse(page: any, urlPattern: string | RegExp) {
  return page.waitForResponse((response: any) => {
    const url = response.url();
    if (typeof urlPattern === 'string') {
      return url.includes(urlPattern);
    }
    return urlPattern.test(url);
  });
}

/**
 * 填写表单
 */
export async function fillForm(page: any, formData: Record<string, string>) {
  for (const [name, value] of Object.entries(formData)) {
    await page.fill(`[name="${name}"]`, value);
  }
}

/**
 * 等待加载完成
 */
export async function waitForLoading(page: any) {
  await page.waitForLoadState('networkidle');
}

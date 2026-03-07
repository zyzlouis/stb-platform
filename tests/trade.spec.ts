import { test, expect } from '@playwright/test';

/**
 * 交易下单区 E2E 测试
 * 验证用户可以输入金额并进行交易
 */

test.describe('交易下单区', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/trade');
  });

  test('应该显示页面标题和表单元素', async ({ page }) => {
    // 验证页面标题
    await expect(page.locator('h1')).toContainText('交易下单');

    // 验证表单元素存在
    await expect(page.getByTestId('exchange-select')).toBeVisible();
    await expect(page.getByTestId('api-key-input')).toBeVisible();
    await expect(page.getByTestId('secret-input')).toBeVisible();
    await expect(page.getByTestId('symbol-select')).toBeVisible();
    await expect(page.getByTestId('amount-input')).toBeVisible();
    await expect(page.getByTestId('buy-button')).toBeVisible();
  });

  test('应该能够选择交易对', async ({ page }) => {
    const symbolSelect = page.getByTestId('symbol-select');

    // 默认选中 BTC/USDT
    await expect(symbolSelect).toHaveValue('BTC/USDT');

    // 切换到 ETH/USDT
    await symbolSelect.selectOption('ETH/USDT');
    await expect(symbolSelect).toHaveValue('ETH/USDT');

    // 切换回 BTC/USDT
    await symbolSelect.selectOption('BTC/USDT');
    await expect(symbolSelect).toHaveValue('BTC/USDT');
  });

  test('应该能够输入金额', async ({ page }) => {
    const amountInput = page.getByTestId('amount-input');

    // 输入金额
    await amountInput.fill('500');
    await expect(amountInput).toHaveValue('500');

    // 输入更大的金额
    await amountInput.fill('1000');
    await expect(amountInput).toHaveValue('1000');
  });

  test('未配置 API 凭证应该显示错误', async ({ page }) => {
    const amountInput = page.getByTestId('amount-input');
    const buyButton = page.getByTestId('buy-button');

    // 只输入金额，不输入 API 凭证
    await amountInput.fill('500');
    await buyButton.click();

    // 等待结果出现
    const tradeResult = page.getByTestId('trade-result');
    await expect(tradeResult).toBeVisible();
    await expect(tradeResult).toContainText('请先配置 API 凭证');
  });

  test('金额小于最小值应该显示错误', async ({ page }) => {
    const apiKeyInput = page.getByTestId('api-key-input');
    const secretInput = page.getByTestId('secret-input');
    const amountInput = page.getByTestId('amount-input');
    const buyButton = page.getByTestId('buy-button');

    // 输入 API 凭证
    await apiKeyInput.fill('test-key');
    await secretInput.fill('test-secret');

    // 输入小于最小值的金额
    await amountInput.fill('5');
    await buyButton.click();

    // 等待结果出现
    const tradeResult = page.getByTestId('trade-result');
    await expect(tradeResult).toBeVisible();
    await expect(tradeResult).toContainText('请输入有效金额');
  });

  test('应该显示风控机制说明', async ({ page }) => {
    // 验证风控说明存在
    await expect(page.locator('text=风控机制')).toBeVisible();
    await expect(page.locator('text=自动止损')).toBeVisible();
    await expect(page.locator('text=保本机制')).toBeVisible();
    await expect(page.locator('text=移动止盈')).toBeVisible();
    await expect(page.locator('text=风控回滚')).toBeVisible();
  });

  test('买入按钮在交易期间应该禁用', async ({ page }) => {
    const apiKeyInput = page.getByTestId('api-key-input');
    const secretInput = page.getByTestId('secret-input');
    const amountInput = page.getByTestId('amount-input');
    const buyButton = page.getByTestId('buy-button');

    // 输入完整信息
    await apiKeyInput.fill('test-key');
    await secretInput.fill('test-secret');
    await amountInput.fill('500');

    // 点击买入按钮
    await buyButton.click();

    // 验证按钮在交易期间被禁用
    await expect(buyButton).toBeDisabled();
    await expect(buyButton).toContainText('交易中...');

    // 等待交易完成
    await expect(page.getByTestId('trade-result')).toBeVisible({ timeout: 15000 });

    // 验证按钮恢复可用
    await expect(buyButton).toBeEnabled();
    await expect(buyButton).toContainText('市价买入');
  });

  test('应该有返回设置的链接', async ({ page }) => {
    const backLink = page.locator('a:has-text("返回设置")');
    await expect(backLink).toBeVisible();
    await expect(backLink).toHaveAttribute('href', '/settings');
  });

  test('金额输入框应该有正确的属性', async ({ page }) => {
    const amountInput = page.getByTestId('amount-input');

    // 验证输入框类型
    await expect(amountInput).toHaveAttribute('type', 'number');
    await expect(amountInput).toHaveAttribute('min', '10');
    await expect(amountInput).toHaveAttribute('step', '10');
  });

  test('完整交易流程测试', async ({ page }) => {
    const exchangeSelect = page.getByTestId('exchange-select');
    const apiKeyInput = page.getByTestId('api-key-input');
    const secretInput = page.getByTestId('secret-input');
    const symbolSelect = page.getByTestId('symbol-select');
    const amountInput = page.getByTestId('amount-input');
    const buyButton = page.getByTestId('buy-button');

    // 1. 选择交易所
    await exchangeSelect.selectOption('binance');

    // 2. 输入 API 凭证
    await apiKeyInput.fill('test-api-key');
    await secretInput.fill('test-secret');

    // 3. 选择交易对
    await symbolSelect.selectOption('BTC/USDT');

    // 4. 输入金额
    await amountInput.fill('500');

    // 5. 点击买入
    await buyButton.click();

    // 6. 等待交易结果
    const tradeResult = page.getByTestId('trade-result');
    await expect(tradeResult).toBeVisible({ timeout: 15000 });

    // 7. 验证结果显示
    await expect(tradeResult).toContainText(/交易成功|交易失败/);
  });
});

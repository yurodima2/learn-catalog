import { expect, test, type Browser, type Page } from '@playwright/test';

const code = process.env.CATALOG_ACCESS_CODE ?? '';
const stateUrl = /\/me\/state$/;

async function login(page: Page) {
  await page.goto('/');
  await page.getByLabel('Індивідуальний код доступу').fill(code);
  const get = page.waitForResponse(
    r => stateUrl.test(r.url()) && r.request().method() === 'GET' && r.status() === 200
  );
  await page.getByRole('button', { name: 'Увійти' }).click();
  await get;
  await expect(page.getByText('Знайдено:')).toBeVisible();
}

async function openDetails(page: Page, index: number) {
  await page.getByRole('button', { name: 'Відкрити деталі' }).nth(index).click();
  await expect(page.getByLabel('Власна примітка')).toBeVisible();
}

async function freshLogin(browser: Browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await login(page);
  return { context, page };
}

test.beforeEach(() => {
  test.skip(!code, 'Змінна CATALOG_ACCESS_CODE не задана');
});

test('позитивний: примітка зберігається, переживає перезавантаження й нову сесію', async ({ page, browser }) => {
  const note = 'e2e-примітка-' + Date.now();
  await login(page);
  await openDetails(page, 0);
  await page.getByLabel('Власна примітка').fill(note);
  const put = page.waitForResponse(
    r => stateUrl.test(r.url()) && r.request().method() === 'PUT' && r.status() === 200
  );
  await page.getByRole('button', { name: 'Зберегти примітку' }).click();
  await put;
  await expect(page.getByText('Синхронізовано')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Знайдено:')).toBeVisible();
  await page.getByLabel('Індивідуальний код доступу').fill(code);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await openDetails(page, 0);
  await expect(page.getByTestId('saved-note')).toHaveText(note);

  const fresh = await freshLogin(browser);
  await openDetails(fresh.page, 0);
  await expect(fresh.page.getByTestId('saved-note')).toHaveText(note);
  await fresh.context.close();
});

test('негативний: порожня й задовга примітка не надсилаються на сервер', async ({ page, browser }) => {
  let puts = 0;
  page.on('request', r => {
    if (stateUrl.test(r.url()) && r.method() === 'PUT') puts++;
  });
  await login(page);
  await openDetails(page, 1);
  await page.getByLabel('Власна примітка').fill('   ');
  await page.getByRole('button', { name: 'Зберегти примітку' }).click();
  await expect(page.getByText('Введіть текст примітки.')).toBeVisible();
  await page.getByLabel('Власна примітка').fill('а'.repeat(121));
  await page.getByRole('button', { name: 'Зберегти примітку' }).click();
  await expect(page.getByText('Примітка задовга')).toBeVisible();
  expect(puts).toBe(0);

  const fresh = await freshLogin(browser);
  await openDetails(fresh.page, 1);
  await expect(fresh.page.getByTestId('saved-note')).toHaveCount(0);
  await fresh.context.close();
});

import { expect, test } from '@playwright/test';

const empty = process.env.DOCS_TEST_FIXTURE === 'empty';

test('root is responsive, keyboard accessible, and has a canonical URL', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Documentation,from the source.');
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(new URL(canonical!).href).toBe('https://docs.greyfoundry.dev/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('only imported sections are advertised and project links load', async ({ page }) => {
  await page.goto('/');
  if (empty) {
    await expect(page.getByText('The next chapter is on its way.')).toBeVisible();
    await expect(page.getByRole('link', { name: /^(Diszig|Taviolo) documentation$/ })).toHaveCount(0);
    const response = await page.goto('/diszig');
    expect(response?.status()).toBe(404);
    return;
  }
  for (const name of ['Diszig', 'Taviolo']) {
    await page.goto('/');
    await page.getByRole('link', { name: `${name} documentation`, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
  }
});

test('project filtering has a recoverable no-results state', async ({ page }) => {
  test.skip(empty);
  await page.goto('/');
  const filter = page.getByRole('searchbox', { name: 'Filter projects' });
  await filter.fill('taviolo');
  await expect(page.getByRole('status')).toHaveText('1 project found');
  await expect(page.getByRole('link', { name: 'Taviolo documentation', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Diszig documentation', exact: true })).toHaveCount(0);
  await filter.fill('unmatched-example');
  await expect(page.getByText('No projects match “unmatched-example”.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filter' }).click();
  await expect(page.getByRole('status')).toHaveText('2 projects');
});

test('shared search opens by keyboard and navigates to an imported page', async ({ page }) => {
  test.skip(empty);
  await page.goto('/');
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('combobox').fill('paper lanterns');
  await dialog.getByRole('option').filter({ hasText: 'Integration guide' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Integration guide', exact: true })).toBeVisible();
});

test('unknown paths return real 404s and project assets resolve', async ({ page, request }) => {
  expect((await request.get('/api/rebuild')).status()).toBe(401);
  const response = await page.goto('/unknown-documentation-project');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to Greyfoundry Docs' })).toHaveAttribute('href', '/');
  if (!empty) {
    const asset = await request.get('/diszig/mark.svg');
    expect(asset.ok()).toBe(true);
    expect(asset.headers()['content-type']).toContain('image/svg+xml');
  }
});

test('portable documentation supports skip-link focus and keyboard tabs', async ({ page }) => {
  test.skip(empty);
  await page.goto('/taviolo/guide');
  await page.keyboard.press('Tab');
  await expect(page.locator('a.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  const rootTab = page.getByRole('tab', { name: 'Repository root', exact: true });
  const docsTab = page.getByRole('tab', { name: 'Inside docs', exact: true });
  await expect(rootTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Run the workspace checks.', { exact: true })).toBeVisible();
  await rootTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(docsTab).toBeFocused();
  await docsTab.press('Enter');
  await expect(docsTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Run the documentation checks.', { exact: true })).toBeVisible();
  await expect(page.locator('.fd-step')).toHaveText(['Write a useful page.', 'Review and validate the result.']);
});

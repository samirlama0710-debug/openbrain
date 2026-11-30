import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Make space for better thinking.' })).toBeVisible();
});

test('captures a note, persists it after reload, and finds it in search', async ({ page }) => {
  await page.getByRole('button', { name: /Capture a thought/ }).first().click();
  await page.locator('#title').fill('Browser test note');
  await page.locator('#body').fill('A saved idea for the OpenBrain browser test.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(page.getByText('Browser test note')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'All notes' }).click();
  await page.locator('#search').fill('browser test');
  await expect(page.getByText('Browser test note')).toBeVisible();
});

test('creates and completes a task', async ({ page }) => {
  await page.getByRole('button', { name: 'Tasks' }).click();
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.locator('#tasktitle').fill('Verify the browser workflow');
  await page.getByRole('button', { name: 'Add task' }).last().click();
  const task = page.getByText('Verify the browser workflow');
  await expect(task).toBeVisible();
  await page.locator('[data-task]').check();
  await expect(task).toHaveClass(/done/);
});

test('imports Markdown locally and exports a JSON backup', async ({ page }) => {
  await page.getByRole('button', { name: 'Privacy & backup' }).click();
  await page.locator('#mdfile').setInputFiles({
    name: 'research.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('# Imported research\n\nKeep this source note.')
  });
  await expect(page.getByText('Imported research')).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export2').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^openbrain-backup-.*\.json$/);
  const stream = await download.createReadStream();
  let json = '';
  for await (const chunk of stream) json += chunk.toString();
  const backup = JSON.parse(json);
  expect(backup.format).toBe('openbrain-backup');
  expect(backup.notes.some(note => note.title === 'Imported research')).toBeTruthy();
});

test('local assistant retrieval works without configuring or contacting an AI provider', async ({ page }) => {
  await page.getByRole('button', { name: /Capture a thought/ }).first().click();
  await page.locator('#title').fill('Project lighthouse');
  await page.locator('#body').fill('The next milestone is launch readiness.');
  await page.getByRole('button', { name: 'Save note' }).click();

  let providerRequests = 0;
  page.on('request', request => {
    if (request.url().includes('/chat/completions')) providerRequests += 1;
  });
  await page.getByRole('button', { name: 'Ask your brain' }).click();
  await page.locator('#question').fill('What is the project lighthouse milestone?');
  await page.getByRole('button', { name: 'Ask my brain' }).click();
  await expect(page.getByText('Project lighthouse')).toBeVisible();
  expect(providerRequests).toBe(0);
});

test('serves a valid PWA manifest and service worker', async ({ page, request }) => {
  const manifest = await request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBeTruthy();
  const data = await manifest.json();
  expect(data.name).toContain('OpenBrain');
  expect(data.display).toBe('standalone');

  const worker = await request.get('/sw.js');
  expect(worker.ok()).toBeTruthy();
  expect(await worker.text()).toContain('openbrain-shell-');
});

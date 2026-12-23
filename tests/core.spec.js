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
  await page.getByRole('button', { name: 'All notes' }).click();
  await expect(page.getByText('Imported research')).toBeVisible();
  await page.getByRole('button', { name: 'Privacy & backup' }).click();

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

test('requires explicit consent before sending matching notes to the configured provider', async ({ page }) => {
  await page.getByRole('button', { name: /Capture a thought/ }).first().click();
  await page.locator('#title').fill('Private meeting note');
  await page.locator('#body').fill('The confidential project milestone is scheduled for Friday.');
  await page.getByRole('button', { name: 'Save note' }).click();

  await page.getByRole('button', { name: 'Privacy & backup' }).click();
  await page.locator('#aiEndpoint').fill('https://provider.example/v1/chat/completions');
  await page.locator('#aiModel').fill('test-model');
  await page.locator('#aiKey').fill('test-key-not-real');
  await page.locator('#saveai').click();
  await expect(page.locator('#aistatus')).toContainText('Saved for this tab only');

  let sentPayload;
  await page.route('https://provider.example/v1/chat/completions', async route => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: {
        'Access-Control-Allow-Origin': 'http://127.0.0.1:4173',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '600'
      }});
      return;
    }
    sentPayload = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': 'http://127.0.0.1:4173', 'Access-Control-Allow-Headers': 'Authorization, Content-Type' },
      body: JSON.stringify({ choices: [{ message: { content: 'The milestone is Friday. [1]' } }] })
    });
  });

  await page.getByRole('button', { name: 'Ask your brain' }).click();
  await page.locator('#question').fill('When is the project milestone?');
  await page.getByRole('button', { name: 'Ask my brain' }).click();
  await expect(page.getByText('Private meeting note')).toBeVisible();
  expect(sentPayload).toBeUndefined();

  await page.getByRole('button', { name: 'Privacy & backup' }).click();
  await page.getByRole('button', { name: 'Ask your brain' }).click();
  await page.locator('#question').fill('When is the project milestone?');
  await page.locator('#aiconsent').check();
  await page.getByRole('button', { name: 'Ask my brain' }).click();
  await expect(page.getByText('The milestone is Friday. [1]')).toBeVisible();
  expect(sentPayload.messages[1].content).toContain('confidential project milestone');
});

test('delete-all removes current records and all recovery snapshots', async ({ page }) => {
  await page.getByRole('button', { name: /Capture a thought/ }).first().click();
  await page.locator('#title').fill('Data to delete');
  await page.locator('#body').fill('This must not remain in snapshots.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Privacy & backup' }).click();
  page.on('dialog', dialog => dialog.accept());
  await page.locator('#wipe').click();
  await page.waitForFunction(() => new Promise(resolve => {
    const request = indexedDB.open('openbrain-db', 2);
    request.onerror = () => resolve(false);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['app', 'snapshots'], 'readonly');
      const appRequest = tx.objectStore('app').get('state');
      const snapshotRequest = tx.objectStore('snapshots').getAll();
      tx.oncomplete = () => { resolve((appRequest.result?.notes || []).length === 0 && snapshotRequest.result.length === 0); db.close(); };
      tx.onerror = () => { resolve(false); db.close(); };
    };
  }), { timeout: 10000 });
  await page.reload();
  const dbState = await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('openbrain-db', 2);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['app', 'snapshots'], 'readonly');
      const appRequest = tx.objectStore('app').get('state');
      const snapshotRequest = tx.objectStore('snapshots').getAll();
      tx.oncomplete = () => { resolve({ state: appRequest.result, snapshots: snapshotRequest.result }); db.close(); };
      tx.onerror = () => reject(tx.error);
    };
  }));
  expect(dbState.state.notes).toHaveLength(0);
  expect(dbState.snapshots).toHaveLength(0);
});

test('tests an AI provider using a note-free request', async ({ page }) => {
  await page.getByRole('button', { name: 'Privacy & backup' }).click();
  await page.locator('#aiEndpoint').fill('https://provider.example/v1/chat/completions');
  await page.locator('#aiModel').fill('test-model');
  await page.locator('#aiKey').fill('test-key-not-real');
  await page.locator('#saveai').click();
  let payload;
  await page.route('https://provider.example/v1/chat/completions', async route => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: {
        'Access-Control-Allow-Origin': 'http://127.0.0.1:4173',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '600'
      }});
      return;
    }
    payload = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': 'http://127.0.0.1:4173', 'Access-Control-Allow-Headers': 'Authorization, Content-Type' },
      body: JSON.stringify({ choices: [{ message: { content: 'OPENBRAIN_OK' } }] })
    });
  });
  await page.locator('#testai').click();
  await expect(page.locator('#aistatus')).toContainText('Connection test passed');
  expect(payload.messages).toEqual([{ role: 'user', content: 'Reply with exactly OPENBRAIN_OK.' }]);
});

function createPdfFixture() {
  const stream = 'BT /F1 18 Tf 20 90 Td (Hello from OpenBrain PDF) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + Buffer.byteLength(stream, 'latin1') + ' >>\nstream\n' + stream + '\nendstream'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
  });
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  offsets.slice(1).forEach(offset => { pdf += String(offset).padStart(10, '0') + ' 00000 n \n'; });
  pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefOffset + '\n%%EOF';
  return Buffer.from(pdf, 'latin1');
}

test('extracts selectable PDF text locally through PDF.js', async ({ page }) => {
  test.setTimeout(90000);
  const pdfModule = await page.request.get('/vendor/pdfjs/pdf.mjs');
  const pdfWorker = await page.request.get('/vendor/pdfjs/pdf.worker.mjs');
  expect(pdfModule.ok(), 'locally hosted PDF.js module must exist').toBeTruthy();
  expect(pdfWorker.ok(), 'locally hosted PDF.js worker must exist').toBeTruthy();
  page.on('dialog', async dialog => { console.log('PDF import result:', dialog.message()); await dialog.accept(); });
  await page.getByRole('button', { name: 'Privacy & backup' }).click();
  await page.locator('#mdfile').setInputFiles({
    name: 'browser-import.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture()
  });
  await page.getByRole('button', { name: 'All notes' }).click();
  await expect(page.getByText('browser-import')).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/Hello from OpenBrain PDF/)).toBeVisible({ timeout: 30000 });
});

test('restores the previous local snapshot without deleting the current record', async ({ page }) => {
  await page.getByRole('button', { name: /Capture a thought/ }).first().click();
  await page.locator('#title').fill('First saved state');
  await page.locator('#body').fill('This is the earlier snapshot.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await page.getByRole('button', { name: /Capture a thought/ }).first().click();
  await page.locator('#title').fill('Second saved state');
  await page.locator('#body').fill('This is the later state.');
  await page.getByRole('button', { name: 'Save note' }).click();

  page.on('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Privacy & backup' }).click();
  await page.locator('#recover').click();
  await page.getByRole('button', { name: 'All notes' }).click();
  await expect(page.getByText('First saved state')).toBeVisible();
  await expect(page.getByText('Second saved state')).toHaveCount(0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app';
import { loadConfig } from './config';

test('serves the page and /health', async () => {
  const app = createApp(loadConfig({ APP_SECRET: 'b'.repeat(32) }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    const health = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok', version: '1.0.0', database: 'not configured' });
    const page = await fetch(`http://127.0.0.1:${port}/`);
    assert.match(await page.text(), /The app is running/);
  } finally {
    server.close();
  }
});

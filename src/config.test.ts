import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ConfigError, loadConfig } from './config';

const secret = 'a'.repeat(32);

test('defaults to 127.0.0.1:3000', () => {
  const config = loadConfig({ APP_SECRET: secret });
  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.port, 3000);
  assert.equal(config.databaseUrl, undefined);
});

test('refuses to start without APP_SECRET', () => {
  assert.throws(() => loadConfig({}), ConfigError);
});

test('refuses a short APP_SECRET', () => {
  assert.throws(() => loadConfig({ APP_SECRET: 'short' }), /too short/);
});

test('refuses an invalid PORT', () => {
  assert.throws(() => loadConfig({ APP_SECRET: secret, PORT: 'eighty' }), /PORT/);
});

test('refuses a DATABASE_URL that is not PostgreSQL', () => {
  assert.throws(() => loadConfig({ APP_SECRET: secret, DATABASE_URL: 'mysql://x' }), /postgres/);
});

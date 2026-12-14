import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const db = { DATABASE_URL: 'postgresql://user:pass@127.0.0.1:5432/tasks' };

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(readConfig({ ...db, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  for (const API_HOST of ['   ', 'has space', 'a '.repeat(130)]) {
    assert.throws(() => readConfig({ ...db, API_HOST }), /API_HOST/);
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const config = readConfig({
    ...db,
    NODE_ENV: 'production',
    LOG_LEVEL: 'warn',
    RELEASE_VERSION: '1.0.0',
  });
  assert.equal(config.environment, 'production');
  assert.equal(config.logLevel, 'warn');
  assert.equal(config.releaseVersion, '1.0.0');
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  for (const NODE_ENV of ['staging', 'prod', 'PRODUCTION']) {
    assert.throws(() => readConfig({ ...db, NODE_ENV }), /NODE_ENV/);
  }
  for (const LOG_LEVEL of ['verbose', 'warning', 'INFO']) {
    assert.throws(() => readConfig({ ...db, LOG_LEVEL }), /LOG_LEVEL/);
  }
  for (const RELEASE_VERSION of ['bad version', 'x'.repeat(65), 'ключ']) {
    assert.throws(() => readConfig({ ...db, RELEASE_VERSION }), /RELEASE_VERSION/);
  }
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () => readConfig({ ...db, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET/,
  );
});
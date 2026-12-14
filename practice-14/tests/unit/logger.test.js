import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

function capture() {
  const lines = [];
  return { lines, output: (line) => lines.push(line) };
}

const fixedClock = () => new Date('2026-11-30T10:00:00.000Z');

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const { lines, output } = capture();
  const logger = createLogger({ level: 'info', output, clock: fixedClock });
  logger.info({ event: 'server_started', host: '127.0.0.1', port: 5505 });

  assert.equal(lines.length, 1);
  assert.match(lines[0], /\n$/);
  const entry = JSON.parse(lines[0]);
  assert.equal(entry.timestamp, '2026-11-30T10:00:00.000Z');
  assert.equal(entry.level, 'info');
  assert.equal(entry.event, 'server_started');
  assert.equal(entry.host, '127.0.0.1');
  assert.equal(entry.port, 5505);
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const { lines, output } = capture();
  const logger = createLogger({ level: 'warn', output, clock: fixedClock });

  logger.debug({ event: 'a' });
  logger.info({ event: 'b' });
  logger.warn({ event: 'c' });
  logger.error({ event: 'd' });

  assert.deepEqual(
    lines.map((line) => JSON.parse(line).event),
    ['c', 'd'],
  );
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const { lines, output } = capture();
  const logger = createLogger({ level: 'info', output, clock: fixedClock });
  logger.info({
    event: 'login',
    password: 'secret',
    user: { password: 'nested', cookie: 'session=1' },
    headers: { Authorization: 'Bearer x', connectionString: 'postgresql://h' },
  });

  const entry = JSON.parse(lines[0]);
  assert.equal(entry.password, '[REDACTED]');
  assert.equal(entry.user.password, '[REDACTED]');
  assert.equal(entry.user.cookie, '[REDACTED]');
  assert.equal(entry.headers.Authorization, '[REDACTED]');
  assert.equal(entry.headers.connectionString, '[REDACTED]');
  assert.doesNotMatch(lines[0], /secret|session=1|Bearer x|postgresql:\/\//);
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const { lines, output } = capture();
  const logger = createLogger({ level: 'info', output, clock: fixedClock });

  const res = new EventEmitter();
  res.statusCode = 201;
  const headers = {};
  res.set = (name, value) => {
    headers[name] = value;
  };

  let ticks = 0;
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'req-123',
    clock: () => (ticks++ === 0 ? 100 : 104),
  });

  let nextCalled = false;
  middleware({ method: 'GET', originalUrl: '/api/tasks?limit=1' }, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(headers['X-Request-Id'], 'req-123');

  assert.equal(lines.length, 0, 'запись должна появиться только по событию ответа');
  res.emit('finish');

  assert.equal(lines.length, 1);
  const entry = JSON.parse(lines[0]);
  assert.equal(entry.event, 'http_request');
  assert.equal(entry.requestId, 'req-123');
  assert.equal(entry.method, 'GET');
  assert.equal(entry.path, '/api/tasks');
  assert.equal(entry.status, 201);
  assert.equal(entry.durationMs, 4);
  assert.equal(entry.timestamp, '2026-11-30T10:00:00.000Z');
});
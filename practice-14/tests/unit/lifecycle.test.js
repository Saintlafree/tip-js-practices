import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

function recordingLogger() {
  const events = [];
  return { events, logger: { info: (entry) => events.push(entry), error: (entry) => events.push(entry) } };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  let closed = false;
  let poolClosed = false;
  const { events, logger } = recordingLogger();
  const shutdown = createShutdown({
    server: { close(callback) { closed = true; callback(); } },
    pool: { end: async () => { poolClosed = true; } },
    logger,
  });

  await shutdown('SIGTERM');

  assert.equal(closed, true);
  assert.equal(poolClosed, true);
  assert.deepEqual(events, [{ event: 'shutdown_complete', signal: 'SIGTERM' }]);
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let serverCloses = 0;
  let poolEnds = 0;
  const { events, logger } = recordingLogger();
  const shutdown = createShutdown({
    server: { close(callback) { serverCloses += 1; callback(); } },
    pool: { end: async () => { poolEnds += 1; } },
    logger,
  });

  const first = shutdown('SIGINT');
  const second = shutdown('SIGINT');
  assert.equal(first, second);
  await Promise.all([first, second]);

  assert.equal(serverCloses, 1);
  assert.equal(poolEnds, 1);
  assert.equal(events.length, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const shutdown = createShutdown({
    server: { close() { /* никогда не вызывает callback */ } },
    pool: { end: async () => {} },
    timeoutMs: 30,
  });

  await assert.rejects(shutdown('SIGTERM'), /Остановка не завершилась за 30 мс/);
});
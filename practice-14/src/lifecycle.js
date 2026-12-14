const DEFAULT_TIMEOUT_MS = 10_000;

function withTimeout(promise, timeoutMs, message) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    timer.unref?.();
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function closeServer(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeIdleConnections?.();
  });
}

export function createShutdown({ server, pool, logger, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  if (!server || typeof server.close !== 'function') {
    throw new TypeError('Для shutdown требуется HTTP-сервер с методом close.');
  }
  if (!pool || typeof pool.end !== 'function') {
    throw new TypeError('Для shutdown требуется pool с методом end.');
  }

  let operation;

  return function shutdown(signal) {
    if (operation) {
      return operation;
    }

    operation = withTimeout(
      (async () => {
        await closeServer(server);
        await pool.end();
        logger?.info({ event: 'shutdown_complete', signal });
      })(),
      timeoutMs,
      `Остановка не завершилась за ${timeoutMs} мс.`,
    );

    return operation;
  };
}
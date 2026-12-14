import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';
import { createPostgresStore } from './store.js';

const DEFAULT_SHUTDOWN_TIMEOUT_MS = 10_000;

function fail(message, logger) {
  const entry = {
    timestamp: new Date().toISOString(),
    level: 'error',
    event: 'startup_failed',
    message,
  };
  if (logger) {
    logger.error({ event: 'startup_failed', message });
  } else {
    process.stdout.write(`${JSON.stringify(entry)}\n`);
  }
  process.exitCode = 1;
}

let pool;
let server;
let logger;

try {
  const config = readConfig();
  logger = createLogger({
    level: config.logLevel,
    output: (line) => process.stdout.write(line),
  });

  pool = createPool(config.connectionString);
  const store = createPostgresStore(pool);
  const app = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    releaseVersion: config.releaseVersion,
    logger,
  });

  server = app.listen(config.port, config.host, () => {
    logger.info({
      event: 'server_started',
      host: config.host,
      port: config.port,
      version: config.releaseVersion,
    });
  });

  server.on('error', (error) => {
    logger.error({
      event: 'server_error',
      message: error.code === 'EADDRINUSE' ? `Порт ${config.port} занят.` : error.message,
    });
    process.exitCode = 1;
    pool?.end().catch(() => {});
  });

  const shutdown = createShutdown({
    server,
    pool,
    logger,
    timeoutMs: DEFAULT_SHUTDOWN_TIMEOUT_MS,
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      logger.info({ event: 'shutdown_started', signal });
      shutdown(signal).then(
        () => {
          process.exitCode = 0;
        },
        (error) => {
          logger.error({ event: 'shutdown_failed', message: error.message });
          process.exitCode = 1;
        },
      );
    });
  }
} catch (error) {
  fail(error.message, logger);
  pool?.end().catch(() => {});
  process.exitCode = 1;
}
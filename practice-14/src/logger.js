import { randomUUID } from 'node:crypto';

const REDACTED = '[REDACTED]';
const SENSITIVE_KEYS = [/^password$/i, /^authorization$/i, /^cookie$/i, /^connectionstring$/i];
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

function redact(value) {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === 'object') {
    const copy = {};
    for (const [key, item] of Object.entries(value)) {
      copy[key] = SENSITIVE_KEYS.some((pattern) => pattern.test(key)) ? REDACTED : redact(item);
    }
    return copy;
  }
  return value;
}

function normalizeFields(fields) {
  return typeof fields === 'string' ? { event: fields } : fields;
}

export function createLogger({ level = 'info', output, clock = () => new Date() } = {}) {
  const write = output ?? ((line) => process.stdout.write(line));
  const threshold = LEVELS[level];
  if (threshold === undefined) {
    throw new Error(`LOG_LEVEL должен быть debug, info, warn или error, получено: ${level}`);
  }

  function emit(emitLevel, fields) {
    if (LEVELS[emitLevel] < threshold) {
      return;
    }
    const entry = redact({
      timestamp: clock().toISOString(),
      level: emitLevel,
      ...normalizeFields(fields ?? {}),
    });
    write(`${JSON.stringify(entry)}\n`);
  }

  return {
    debug: (fields) => emit('debug', fields),
    info: (fields) => emit('info', fields),
    warn: (fields) => emit('warn', fields),
    error: (fields) => emit('error', fields),
  };
}

export function requestLogger({ logger, createRequestId = randomUUID, clock = () => performance.now() } = {}) {
  if (!logger || typeof logger.info !== 'function') {
    throw new TypeError('Для requestLogger требуется logger с методом info.');
  }
  return (req, res, next) => {
    const requestId = createRequestId();
    req.requestId = requestId;
    res.set('X-Request-Id', requestId);
    const startedAt = clock();
    res.on('finish', () => {
      logger.info({
        event: 'http_request',
        requestId,
        method: req.method,
        path: String(req.originalUrl ?? req.url ?? '').split('?', 1)[0],
        status: res.statusCode,
        durationMs: clock() - startedAt,
      });
    });
    next();
  };
}
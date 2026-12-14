function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

function parseHost(raw) {
  const host = raw?.trim();
  if (!host || /\s/.test(host) || host.length > 255) {
    throw new Error('API_HOST должен быть непустой строкой без пробелов не длиннее 255 символов.');
  }
  return host;
}

const ENVIRONMENTS = new Set(['development', 'test', 'production']);
const LOG_LEVELS = new Set(['debug', 'info', 'warn', 'error']);

function parseEnvironment(raw) {
  const environment = raw?.trim() || 'development';
  if (!ENVIRONMENTS.has(environment)) {
    throw new Error('NODE_ENV должен быть development, test или production.');
  }
  return environment;
}

function parseLogLevel(raw) {
  const logLevel = raw?.trim() || 'info';
  if (!LOG_LEVELS.has(logLevel)) {
    throw new Error('LOG_LEVEL должен быть debug, info, warn или error.');
  }
  return logLevel;
}

function parseReleaseVersion(raw) {
  const releaseVersion = raw?.trim() || '0.0.0-local';
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(releaseVersion)) {
    throw new Error('RELEASE_VERSION должен содержать 1–64 символа: буквы, цифры, ., _, -.');
  }
  return releaseVersion;
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const config = {
    host: parseHost(env.API_HOST ?? '127.0.0.1'),
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset: parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET'),
    environment: parseEnvironment(env.NODE_ENV),
    logLevel: parseLogLevel(env.LOG_LEVEL),
    releaseVersion: parseReleaseVersion(env.RELEASE_VERSION),
  };
  if (config.environment === 'production' && config.enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET=true запрещён в production.');
  }
  return config;
}
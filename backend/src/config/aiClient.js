const axios = require('axios');

const DEFAULT_TIMEOUT = 120000;
const MIN_TIMEOUT = 1000;
const MAX_TIMEOUT = 120000;

const ALLOWED_ENDPOINTS = new Set([
  'health',
  'predict-intent',
  'extract-order',
  'recommend-bundle',
  'ask-menu',
  'route-intent',
]);

class AiClientError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'AiClientError';
    this.code = code;
  }
}

const getAiConfig = () => {
  const baseUrl = process.env.AI_SERVICE_URL;
  const username = process.env.AI_SERVICE_USERNAME || '';
  const password = process.env.AI_SERVICE_PASSWORD || '';

  if (!baseUrl) {
    throw new AiClientError(
      'AI_NOT_CONFIGURED',
      'Layanan AI belum dikonfigurasi.'
    );
  }

  let url;

  try {
    url = new URL(baseUrl);

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      throw new Error('Invalid AI URL');
    }

    const isLocal = [
      'localhost',
      '127.0.0.1',
      '[::1]',
    ].includes(url.hostname);

    if (url.protocol !== 'https:' && !isLocal) {
      throw new Error('Remote AI requires HTTPS');
    }

    if (!isLocal && (!username || !password)) {
      throw new Error('Remote AI requires credentials');
    }

    if (
      Boolean(username) !== Boolean(password) ||
      username.includes(':')
    ) {
      throw new Error('Invalid AI credentials');
    }
  } catch {
    throw new AiClientError(
      'AI_NOT_CONFIGURED',
      'Konfigurasi layanan AI tidak valid.'
    );
  }

  const configured = Number(process.env.AI_TIMEOUT_MS);

  const timeout =
    Number.isInteger(configured) &&
    configured >= MIN_TIMEOUT &&
    configured <= MAX_TIMEOUT
      ? configured
      : DEFAULT_TIMEOUT;

  return {
    baseUrl: url.href.replace(/\/+$/, ''),
    timeout,
    auth: username && password
      ? { username, password }
      : undefined,
  };
};

const requestAi = async (endpoint, body) => {
  if (!ALLOWED_ENDPOINTS.has(endpoint)) {
    throw new AiClientError(
      'AI_INVALID_ENDPOINT',
      'Endpoint AI tidak valid.'
    );
  }

  const config = getAiConfig();
  const isHealth = endpoint === 'health';

  const response = await axios.request({
    url: `${config.baseUrl}/api/v1/${endpoint}`,
    method: isHealth ? 'GET' : 'POST',
    data: isHealth ? undefined : body,

    auth: config.auth,

    timeout: isHealth
      ? Math.min(config.timeout, 10000)
      : config.timeout,

    signal: AbortSignal.timeout(
      isHealth
        ? Math.min(config.timeout, 10000)
        : config.timeout
    ),

    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true',
    },

    maxRedirects: 0,
    maxContentLength: 1024 * 1024,
    maxBodyLength: 64 * 1024,

    responseType: 'text',
    transformResponse: [(data) => data],

    validateStatus: () => true,
  });

  let payload;

  try {
    payload = JSON.parse(response.data);
  } catch {
    payload = null;
  }

  return {
    status: response.status,
    ok: response.status >= 200 && response.status < 300,
    payload,
  };
};

module.exports = {
  AiClientError,
  getAiConfig,
  requestAi,
};

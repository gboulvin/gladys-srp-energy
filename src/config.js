// Defaults mirror the `default` values of the manifest `config_schema`
// (test/manifest.test.js checks it). Credentials have no default.
export const DEFAULT_CONFIG = {
  account_id: '',
  username: '',
  password: '',
  // Seconds between two reads of the SRP account. SRP publishes its hourly
  // data with a delay, so reading more often than hourly brings nothing.
  poll_frequency: 3600,
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings, credentials with stray spaces).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    account_id: String(raw.account_id ?? '').trim(),
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(poll) && poll >= 60 ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}

export function isConfigured(config) {
  return Boolean(config.account_id && config.username && config.password);
}

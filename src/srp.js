// -----------------------------------------------------------------------------
// Client of the SRP (Salt River Project) customer portal: hourly electricity
// usage of one account, the same data the Home Assistant `srp_energy`
// integration reads. SRP has no public API: this follows the portal's own
// JSON endpoints, so keep the parsing tolerant.
//
// `fetchImpl` is injectable: the tests never touch the network.
// -----------------------------------------------------------------------------

const BASE_URL = 'https://myaccount.srpnet.com/myaccountapi/api';
// Arizona does not observe daylight saving time: SRP days are UTC-7 all year.
const PHOENIX_OFFSET_MS = -7 * 3600 * 1000;

/** `YYYY-MM-DD` of a date, in Phoenix time. */
export function phoenixDay(date = new Date()) {
  return new Date(date.getTime() + PHOENIX_OFFSET_MS).toISOString().slice(0, 10);
}

function usDate(day) {
  const [y, m, d] = day.split('-');
  return `${m}/${d}/${y}`;
}

/**
 * Normalize the rows of the portal's hourly detail. Rows without a usable
 * date or kWh figure are dropped. Sorted by time.
 */
export function parseHourlyUsage(payload) {
  const rows = Array.isArray(payload) ? payload : (payload?.hourlyUsage ?? payload?.data ?? []);
  return rows
    .map((row) => {
      const iso = row.isoDateTime ?? row.isoDate ?? row.date;
      const day = typeof iso === 'string' ? iso.slice(0, 10) : '';
      const kwh = Number(row.totalKwh ?? row.kwh ?? row.usage);
      const cost = Number(row.totalCost ?? row.cost ?? 0);
      return { iso: String(iso), day, kwh, cost: Number.isFinite(cost) ? cost : 0 };
    })
    .filter((row) => /^\d{4}-\d{2}-\d{2}/.test(row.day) && Number.isFinite(row.kwh))
    .sort((a, b) => a.iso.localeCompare(b.iso));
}

/**
 * Summarize hourly rows: the last hour with data, and the total of the latest
 * day with data (SRP is usually a day late, so that is rarely "today").
 */
export function summarizeUsage(rows) {
  if (rows.length === 0) {
    return null;
  }
  const last = rows[rows.length - 1];
  const dayRows = rows.filter((row) => row.day === last.day);
  return {
    day: last.day,
    lastHourIso: last.iso,
    lastHourKwh: last.kwh,
    dayKwh: Math.round(dayRows.reduce((sum, row) => sum + row.kwh, 0) * 1000) / 1000,
    dayCost: Math.round(dayRows.reduce((sum, row) => sum + row.cost, 0) * 100) / 100,
  };
}

export class SrpClient {
  constructor({ accountId, username, password, fetchImpl = globalThis.fetch }) {
    this.accountId = accountId;
    this.username = username;
    this.password = password;
    this.fetch = fetchImpl;
    this.cookies = new Map();
  }

  async #request(path, options = {}) {
    const response = await this.fetch(`${BASE_URL}/${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(this.cookies.size
          ? { Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ') }
          : {}),
        ...options.headers,
      },
      signal: AbortSignal.timeout(20_000),
    });
    for (const line of response.headers?.getSetCookie?.() ?? []) {
      const [pair] = line.split(';');
      const index = pair.indexOf('=');
      this.cookies.set(pair.slice(0, index).trim(), pair.slice(index + 1));
    }
    if (!response.ok) {
      // Status only: never echo the body, it may carry account details.
      throw new Error(`SRP request failed (HTTP ${response.status})`);
    }
    return response;
  }

  /** Open a session; throws on bad credentials. */
  async login() {
    const token = await (await this.#request('login/antiforgerytoken')).text();
    const xsrf = token.replace(/"/g, '');
    await this.#request('login/authorize', {
      method: 'POST',
      headers: { 'X-CSRF-TOKEN': xsrf },
      body: JSON.stringify({ username: this.username, password: this.password }),
    });
    this.xsrf = xsrf;
  }

  /** Hourly usage between two `YYYY-MM-DD` days (inclusive). */
  async hourlyUsage(startDay, endDay) {
    if (!this.xsrf) {
      await this.login();
    }
    const query = new URLSearchParams({
      billaccount: this.accountId,
      beginDate: usDate(startDay),
      endDate: usDate(endDay),
      interval: 'h',
    });
    const response = await this.#request(`usage/hourlydetail?${query}`, {
      headers: { 'X-CSRF-TOKEN': this.xsrf },
    });
    return parseHourlyUsage(await response.json());
  }
}

/**
 * Read the last three days of usage and summarize them (null if SRP returned
 * nothing yet).
 */
export async function fetchUsage(config, { client, now = new Date() } = {}) {
  const srp =
    client ??
    new SrpClient({
      accountId: config.account_id,
      username: config.username,
      password: config.password,
    });
  const start = phoenixDay(new Date(now.getTime() - 3 * 24 * 3600 * 1000));
  return summarizeUsage(await srp.hourlyUsage(start, phoenixDay(now)));
}

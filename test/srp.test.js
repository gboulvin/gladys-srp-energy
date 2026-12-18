import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SrpClient, fetchUsage, parseHourlyUsage, phoenixDay, summarizeUsage } from '../src/srp.js';

const PAYLOAD = [
  { isoDateTime: '2026-12-16T01:00:00', totalKwh: '1.5', totalCost: '0.15' },
  { isoDateTime: '2026-12-16T00:00:00', totalKwh: '2', totalCost: '0.2' },
  { isoDateTime: '2026-12-15T23:00:00', totalKwh: '9', totalCost: '1' },
  { isoDateTime: 'garbage', totalKwh: 'x' },
];

function fakeFetch(calls) {
  return async (url, options) => {
    calls.push({ url: String(url), options });
    const headers = { getSetCookie: () => ['sess=abc; Path=/; HttpOnly'] };
    if (url.endsWith('antiforgerytoken')) {
      return { ok: true, headers, text: async () => '"tok"' };
    }
    if (url.endsWith('authorize')) {
      return { ok: true, headers, text: async () => '' };
    }
    return { ok: true, headers, json: async () => PAYLOAD };
  };
}

test('parseHourlyUsage drops unusable rows and sorts by time', () => {
  const rows = parseHourlyUsage(PAYLOAD);
  assert.equal(rows.length, 3);
  assert.deepEqual(
    rows.map((r) => r.kwh),
    [9, 2, 1.5],
  );
});

test('summarizeUsage totals the latest day and returns null without rows', () => {
  assert.equal(summarizeUsage([]), null);
  const usage = summarizeUsage(parseHourlyUsage(PAYLOAD));
  assert.equal(usage.day, '2026-12-16');
  assert.equal(usage.lastHourKwh, 1.5);
  assert.equal(usage.dayKwh, 3.5);
  assert.equal(usage.dayCost, 0.35);
});

test('phoenixDay uses UTC-7', () => {
  assert.equal(phoenixDay(new Date('2026-12-18T05:00:00Z')), '2026-12-17');
});

test('the client logs in, keeps the session cookie and asks the account usage', async () => {
  const calls = [];
  const client = new SrpClient({
    accountId: '42',
    username: 'u',
    password: 'p',
    fetchImpl: fakeFetch(calls),
  });
  const rows = await client.hourlyUsage('2026-12-15', '2026-12-16');
  assert.equal(rows.length, 3);
  const last = calls.at(-1);
  assert.match(last.url, /billaccount=42/);
  assert.match(last.url, /beginDate=12%2F15%2F2026/);
  assert.equal(last.options.headers.Cookie, 'sess=abc');
});

test('a refused request fails without leaking the body', async () => {
  const client = new SrpClient({
    accountId: '1',
    username: 'u',
    password: 'secret',
    fetchImpl: async () => ({ ok: false, status: 401, headers: {}, text: async () => 'secret' }),
  });
  await assert.rejects(
    client.login(),
    (err) => /HTTP 401/.test(err.message) && !/secret/.test(err.message),
  );
});

test('fetchUsage summarizes through an injected client', async () => {
  const client = { hourlyUsage: async () => parseHourlyUsage(PAYLOAD) };
  const usage = await fetchUsage({}, { client, now: new Date('2026-12-18T12:00:00Z') });
  assert.equal(usage.dayKwh, 3.5);
});

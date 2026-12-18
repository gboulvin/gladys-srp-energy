import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';
import {
  buildDiscoveredDevices,
  createPoller,
  DEVICE_BLUEPRINTS,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { USAGE_UPDATED_TRIGGER, resetUsageCache, srpAccount } from '../src/devices/srpAccount.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { USAGE_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ account_id: '123', username: 'u', password: 'p' });
const row = (hour, kwh) => ({
  iso: `2026-12-16T${hour}:00:00`,
  day: '2026-12-16',
  kwh,
  cost: kwh / 10,
});
const clientWith = (rows) => ({ hourlyUsage: async () => rows });

test('normalizeConfig trims, coerces and falls back to the defaults', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
  assert.equal(normalizeConfig({ account_id: ' 7 ', poll_frequency: '600' }).account_id, '7');
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 3600);
  assert.equal(isConfigured(config), true);
  assert.equal(isConfigured(normalizeConfig()), false);
});

test('Gladys accepts the discovery payload, with every column it needs', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.features.length, 3);
  for (const f of device.features) {
    assert.ok(f.name && Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
    assert.equal(f.read_only, true);
    assert.equal(f.has_feedback, false);
  }
  assert.ok(findBlueprintByDevice(gladys, { external_id: device.external_id }, config));
});

test('a poll publishes the states, and fires the trigger only for a new hour', async () => {
  resetUsageCache();
  const gladys = createFakeGladys();
  await srpAccount.onPoll(gladys, config, { client: clientWith([row('01', 1), row('02', 2)]) });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'no event for the first read');
  assert.equal(gladys.fake.states.length, 3);

  await srpAccount.onPoll(gladys, config, { client: clientWith([row('01', 1), row('02', 2)]) });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'same hour, no event');

  await srpAccount.onPoll(gladys, config, {
    client: clientWith([row('01', 1), row('02', 2), row('03', 4)]),
  });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, USAGE_UPDATED_TRIGGER);
  assert.equal(event.data.kwh, 4);
  assert.equal(event.data.day_kwh, 7);
  assert.ok(manifest.scene_triggers.some((t) => t.key === event.key));
});

test('an unconfigured account is not polled', async () => {
  const gladys = createFakeGladys();
  assert.equal(await srpAccount.onPoll(gladys, normalizeConfig()), null);
  assert.equal(gladys.fake.states.length, 0);
});

test('the poller applies the refresh interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  t.mock.method(srpAccount, 'onPoll', async () => null);
  const poll = createPoller();
  const device = { external_id: DEVICE_BLUEPRINTS[0].deviceExternalId(gladys, config) };
  assert.equal(await poll(gladys, device, config), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, config), false);
  t.mock.timers.tick(3_600_000);
  assert.equal(await poll(gladys, device, config), true);
});

test('the refresh_usage scene action returns the declared outputs and fires no event', async (t) => {
  resetUsageCache();
  const gladys = createFakeGladys();
  const rows = [row('01', 1), row('02', 2)];
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: true,
    headers: { getSetCookie: () => [] },
    text: async () => '"t"',
    json: async () => [
      { isoDateTime: rows[0].iso, totalKwh: 1, totalCost: 0.1 },
      { isoDateTime: rows[1].iso, totalKwh: 2, totalCost: 0.2 },
    ],
    url,
  }));
  const out = await SCENE_ACTIONS.refresh_usage(gladys, { fields: {}, config });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key).sort();
  assert.deepEqual(Object.keys(out).sort(), declared);
  assert.equal(out.day_kwh, 3);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await assert.rejects(
    SCENE_ACTIONS.refresh_usage(gladys, { fields: {}, config: normalizeConfig() }),
    /not configured/,
  );
});

test('the widget content is valid, configured or not', async () => {
  const gladys = createFakeGladys();
  const widget = WIDGETS[USAGE_STATUS_WIDGET];
  for (const cfg of [config, normalizeConfig()]) {
    const content = await widget.get(gladys, {
      settings: {},
      language: 'en',
      units: 'metric',
      config: cfg,
    });
    assert.deepEqual(validateWidgetContent(content), []);
  }
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', config }), /Unknown/);
});

test('the test_connection action reports the usage', async () => {
  await assert.rejects(
    srpAccount.actions.test_connection(createFakeGladys(), { config: normalizeConfig() }),
    /Fill in/,
  );
});

// -----------------------------------------------------------------------------
// Device type: SRP ACCOUNT. One device per SRP bill account, read-only energy
// sensors refreshed by polling the SRP portal (cloud).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { isConfigured } from '../config.js';
import { fetchUsage } from '../srp.js';

const DEVICE_TYPE = 'srp-account';
const logger = createLogger({ name: DEVICE_TYPE });

export const USAGE_UPDATED_TRIGGER = 'usage_updated';

const FEATURE = { LAST_HOUR: 'last-hour-kwh', DAY_KWH: 'day-kwh', DAY_COST: 'day-cost' };

// Latest summary, shared with the scene action and the widget; and the hour
// already announced, so a trigger fires once per new hour of data.
let latest = null;
let lastAnnounced = null;

export const getLatestUsage = () => latest;
export function resetUsageCache() {
  latest = null;
  lastAnnounced = null;
}

// The platform id is the SRP account number, never a label.
const platformId = (config) => config.account_id || 'unconfigured';

export const srpAccount = {
  key: DEVICE_TYPE,
  sceneTriggers: [USAGE_UPDATED_TRIGGER],

  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, platformId(config)).device;
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
    const sensor = (key, name, type, unit, max) => ({
      name,
      external_id: ids.feature(key),
      category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
      type,
      unit,
      min: 0,
      max,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
    return {
      name: `SRP account ${config.account_id}`.trim(),
      external_id: ids.device,
      should_poll: true,
      // Gladys polls once a minute at best: the config interval is applied by
      // createPoller (./index.js).
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        sensor(
          FEATURE.LAST_HOUR,
          'Last hour usage',
          DEVICE_FEATURE_TYPES.ENERGY_SENSOR.ENERGY,
          DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
          1000,
        ),
        sensor(
          FEATURE.DAY_KWH,
          'Daily usage',
          DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
          DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
          10000,
        ),
        sensor(
          FEATURE.DAY_COST,
          'Daily cost',
          DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION_COST,
          DEVICE_FEATURE_UNITS.DOLLAR,
          10000,
        ),
      ],
    };
  },

  actions: {
    async test_connection(gladys, { config }) {
      if (!isConfigured(config)) {
        throw new Error('Fill in the account number, username and password first.');
      }
      const usage = await fetchUsage(config);
      if (!usage) {
        return {
          en: 'Connected to SRP, but no usage data is available yet.',
          fr: "Connecté à SRP, mais aucune donnée de consommation n'est encore disponible.",
          de: 'Mit SRP verbunden, aber noch keine Verbrauchsdaten verfügbar.',
          es: 'Conectado a SRP, pero aún no hay datos de consumo.',
        };
      }
      return {
        en: `Connected to SRP: ${usage.dayKwh} kWh on ${usage.day}.`,
        fr: `Connecté à SRP : ${usage.dayKwh} kWh le ${usage.day}.`,
        de: `Mit SRP verbunden: ${usage.dayKwh} kWh am ${usage.day}.`,
        es: `Conectado a SRP: ${usage.dayKwh} kWh el ${usage.day}.`,
      };
    },
  },

  /**
   * Read the account, publish the states and fire `usage_updated` when a new
   * hour of data appeared. Resolves the summary (null: nothing yet).
   */
  async onPoll(gladys, config, { client, announce = true } = {}) {
    if (!isConfigured(config)) {
      logger.debug('Poll skipped: the account is not configured');
      return null;
    }
    const usage = await fetchUsage(config, { client });
    if (!usage) {
      return null;
    }
    latest = usage;
    const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
    await gladys.publishStates([
      { device_feature_external_id: ids.feature(FEATURE.LAST_HOUR), state: usage.lastHourKwh },
      { device_feature_external_id: ids.feature(FEATURE.DAY_KWH), state: usage.dayKwh },
      { device_feature_external_id: ids.feature(FEATURE.DAY_COST), state: usage.dayCost },
    ]);
    // Scene actions and widget taps pass `announce: false`: firing an event as
    // a consequence of a received action could loop through a scene.
    if (!announce) {
      return usage;
    }
    // The first read after a start only records the hour: no event for old data.
    const isNew = lastAnnounced !== null && usage.lastHourIso > lastAnnounced;
    lastAnnounced = usage.lastHourIso;
    if (isNew) {
      await gladys.publishSceneEvent(USAGE_UPDATED_TRIGGER, {
        device: ids.device,
        kwh: usage.lastHourKwh,
        day_kwh: usage.dayKwh,
        cost: usage.dayCost,
        date: usage.day,
      });
    }
    return usage;
  },
};

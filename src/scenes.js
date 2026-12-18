// Scene actions: handlers keyed by the manifest `scene_actions` keys. The
// scene TRIGGER (usage_updated) is fired by src/devices/srpAccount.js.

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { srpAccount } from './devices/srpAccount.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read SRP now and hand the figures to the next actions of the scene.
  async refresh_usage(gladys, { config }) {
    logger.info('Scene action refresh_usage');
    if (!isConfigured(config)) {
      throw new Error('The SRP account is not configured');
    }
    const usage = await srpAccount.onPoll(gladys, config, { announce: false });
    return {
      found: usage !== null,
      last_hour_kwh: usage?.lastHourKwh ?? 0,
      day_kwh: usage?.dayKwh ?? 0,
      day_cost: usage?.dayCost ?? 0,
    };
  },
};

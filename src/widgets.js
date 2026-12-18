// Dashboard widget: the latest SRP usage figures, plus a refresh button.

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { srpAccount, getLatestUsage } from './devices/srpAccount.js';

const logger = createLogger({ name: 'widgets' });

export const USAGE_STATUS_WIDGET = 'usage_status';
const ACTIONS = { REFRESH: 'refresh' };

export const WIDGETS = {
  [USAGE_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${USAGE_STATUS_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'Fill in your SRP account in the integration configuration.',
                fr: "Renseignez votre compte SRP dans la configuration de l'intégration.",
                de: 'Tragen Sie Ihr SRP-Konto in der Konfiguration der Integration ein.',
                es: 'Introduzca su cuenta SRP en la configuración de la integración.',
              },
            },
          ],
        };
      }
      const device = srpAccount.buildDevice(gladys, config);
      const usage = getLatestUsage();
      return {
        ttl_seconds: 600,
        components: [
          // Live tiles bound to the published states.
          ...device.features.map((f) => ({
            type: 'value',
            label: { en: f.name },
            icon: 'zap',
            device_feature: f.external_id,
          })),
          {
            type: 'text',
            text: usage
              ? {
                  en: `Latest data: ${usage.day}`,
                  fr: `Dernières données : ${usage.day}`,
                  de: `Neueste Daten: ${usage.day}`,
                  es: `Últimos datos: ${usage.day}`,
                }
              : {
                  en: 'No data read yet.',
                  fr: 'Aucune donnée lue pour le moment.',
                  de: 'Noch keine Daten gelesen.',
                  es: 'Aún no se han leído datos.',
                },
          },
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Actualiser',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${USAGE_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const usage = await srpAccount.onPoll(gladys, config, { announce: false });
      return usage
        ? {
            en: 'Usage refreshed.',
            fr: 'Consommation actualisée.',
            de: 'Verbrauch aktualisiert.',
            es: 'Consumo actualizado.',
          }
        : {
            en: 'No data available yet.',
            fr: 'Aucune donnée disponible.',
            de: 'Noch keine Daten verfügbar.',
            es: 'Aún no hay datos.',
          };
    },
  },
};

/** Ask the core to re-pull the widgets now (fire-and-forget). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}

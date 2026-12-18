# SRP Energy

Hourly electricity usage of your SRP account (Salt River Project, Arizona).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **SRP Energy** and click **Install**.
3. Wait for the container to start.

## Configuration

Enter your SRP **account number**, your **My Account username and password** (myaccount.srpnet.com), then use **Test the SRP connection**. The refresh interval defaults to one hour: SRP publishes its data with a delay, usually a day. The integration is for SRP customers in the United States, through the SRP cloud.

## Scenes and dashboards

The **SRP account** device shows the last hour usage (kWh), the daily usage (kWh) and the daily cost ($) of the latest day SRP published.

- **Trigger** _New usage data_: fires when SRP publishes a new hour (variables: kWh, day total, cost, date).
- **Action** _Refresh SRP usage_: reads SRP now and returns the figures to the following actions.
- **Widget** _SRP usage_: the three values, the date of the latest data and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-srp-energy/issues).

# SRP Energy

Stündlicher Stromverbrauch Ihres SRP-Kontos (Salt River Project, Arizona).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **SRP Energy** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Tragen Sie Ihre SRP-**Kontonummer** sowie **Benutzernamen und Passwort von My Account** (myaccount.srpnet.com) ein und klicken Sie auf **SRP-Verbindung testen**. Das Aktualisierungsintervall beträgt standardmäßig eine Stunde: SRP veröffentlicht seine Daten verzögert, meist um einen Tag. Die Integration richtet sich an SRP-Kunden in den USA und nutzt die SRP-Cloud.

## Szenen und Dashboards

Das Gerät **SRP-Konto** zeigt den Verbrauch der letzten Stunde (kWh), den Tagesverbrauch (kWh) und die Tageskosten ($) des neuesten von SRP veröffentlichten Tages.

- **Auslöser** _Neue Verbrauchsdaten_: wird ausgelöst, wenn SRP eine neue Stunde veröffentlicht (Variablen: kWh, Tagessumme, Kosten, Datum).
- **Aktion** _SRP-Verbrauch aktualisieren_: liest SRP sofort und gibt die Werte an die folgenden Aktionen weiter.
- **Widget** _SRP-Verbrauch_: die drei Werte, das Datum der neuesten Daten und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-srp-energy/issues).

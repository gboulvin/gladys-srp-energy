# SRP Energy

Consommation électrique horaire de votre compte SRP (Salt River Project, Arizona).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **SRP Energy** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Saisissez votre **numéro de compte** SRP, votre **identifiant et mot de passe My Account** (myaccount.srpnet.com), puis utilisez **Tester la connexion SRP**. L'intervalle de rafraîchissement est d'une heure par défaut : SRP publie ses données avec un délai, souvent un jour. L'intégration s'adresse aux clients SRP aux États-Unis, via le cloud SRP.

## Scènes et tableaux de bord

L'appareil **Compte SRP** affiche la consommation de la dernière heure (kWh), la consommation journalière (kWh) et le coût journalier ($) du dernier jour publié par SRP.

- **Déclencheur** _Nouvelles données de consommation_ : émis quand SRP publie une nouvelle heure (variables : kWh, total du jour, coût, date).
- **Action** _Actualiser la consommation SRP_ : lit SRP maintenant et renvoie les valeurs aux actions suivantes.
- **Widget** _Consommation SRP_ : les trois valeurs, la date des dernières données et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-srp-energy/issues).

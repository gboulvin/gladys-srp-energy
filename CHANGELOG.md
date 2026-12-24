# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-18

### Added

- SRP Energy integration: hourly electricity usage of an SRP account (kWh and cost sensors), `usage_updated` scene trigger, `refresh_usage` scene action, `usage_status` dashboard widget and a connection test button.
- Descriptions and texts in English, French, German and Spanish; the integration is declared for the US (`countries`) and the cloud transport.

### Changed

- Updated the SDK check: `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template's demo devices, weather provider, scene trigger, action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-srp-energy/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-srp-energy/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-srp-energy/releases/tag/v1.1.0

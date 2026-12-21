# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-20

### Added

- ✅ **Contracts**
  - Shared `@fleet/contracts` package with the versioned MQTT topic catalog and a strict `parseDeviceTopic`
  - zod contracts for telemetry, status, commands and command acks, with a maximum command age
  - The demo fleet (`DEMO_FLEET`) with its threshold rules, and the API and live event types
  - The scripted demo scenario and the `evaluateThreshold` hysteresis rule
- ✅ **Simulator**
  - Eight virtual devices, each with its own MQTT connection and broker credential
  - Presence through a retained `online` status and an `offline` Last Will
  - A scripted cold room excursion and a power loss that repeat every three minutes
  - Acks for the `set-interval` and `reboot` commands, and a failed ack for commands that arrive expired
- ✅ **Delivery**
  - CI with Biome, type check, unit tests and build

[Unreleased]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/lean0mar/iot-fleet-monitor/releases/tag/v0.1.0

# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.13.0] - 2026-12-28

### Added

- ✅ **API - Notifications**
  - A message to a webhook when an alert opens and when it closes, with the text Discord and Slack read. It is off until `ALERT_WEBHOOK_URL` is set
  - Up to ten attempts, waiting longer each time, with the same id on every one
  - Routes to list the notifications that could not be delivered and to send them again, with a session

## [0.12.0] - 2026-12-28

### Added

- ✅ **API - Sessions**
  - Sign in, sign out and read the current session, with a demo user set through `DEMO_USERNAME` and `DEMO_PASSWORD`
  - A client waits a minute after five failed attempts
  - `SESSION_COOKIE_SECURE` for a stack behind HTTPS
- ✅ **Dashboard - Sessions**
  - Sign in from the controls of a device, and a button to sign out
  - The latest commands show who sent each one
  - The demo without Docker follows the same rules

### Changed

- 🔐 **API - Commands**
  - Sending a command needs a session; watching the fleet stays open

## [0.11.0] - 2026-12-28

### Added

- ✅ **API - Commands**
  - Send `set-interval` and `reboot` to a device, and list its last ten commands with their result
  - The answer of the device marks a command as done or failed, and one without an answer expires after 30 seconds
  - A command to an offline device is rejected and not kept for later
  - `command-changed` live event
- ✅ **Dashboard - Commands**
  - Controls in the device details to change the reporting interval and to reboot, with confirmation
  - Latest commands of the device, updated live
  - The demo without Docker answers commands too

## [0.10.2] - 2026-12-28

### Changed

- 🐳 **Delivery - Docker images**
  - The first build takes about 40% less on a small server, and a change in the code no longer reinstalls the dependencies

### Fixed

- 🐛 **Delivery - Docker images**
  - The API and simulator images carry exactly the versions in the lockfile, the same ones the tests run with

## [0.10.1] - 2026-12-27

### Fixed

- 🐛 **API - Fleet**
  - Active alerts and online devices in the fleet summary are up to date on every request, so the dashboard counters change as soon as an alert opens or a device goes offline

## [0.10.0] - 2026-12-27

### Added

- ✅ **Delivery - README**
  - Architecture, the decision behind each problem, MQTT topics, HTTP routes, tests by layer and configuration
  - Quick start with one command, and a way to try the dashboard without Docker
- ✅ **Delivery - Demo media**
  - A GIF and two screenshots of the dashboard, recorded from the running stack
  - Workflow that records them again on demand

## [0.9.0] - 2026-12-24

### Added

- ✅ **Delivery - Docker Compose**
  - The whole stack starts with `docker compose up`: TimescaleDB, Redis, Mosquitto, the API, the simulator and the dashboard
  - Demo defaults for every setting, overridable from a `.env` file, and a dev override that exposes the database and Redis
  - nginx in front of the dashboard and the API, with the live stream unbuffered
- ✅ **Delivery - Tests**
  - Integration tests of the path from a device to the database, against the real broker, TimescaleDB and Redis
  - Playwright end to end tests on the running stack, with an axe check for WCAG 2.2 AA
  - Both suites run in CI on every pull request

## [0.8.0] - 2026-12-23

### Added

- ✅ **Dashboard - Live**
  - Readings, presence and alerts applied to the screen as they happen, without reloading
  - Stream status in the header, and automatic reconnection with a full refresh once it is back
  - A feed with the last MQTT messages
- ✅ **Dashboard - Alerts**
  - Active and recently resolved alerts in a side column, each one opening its device
  - Alert history in the device details
- ✅ **Dashboard - Fleet**
  - Summary with active alerts, devices online, readings per minute and resolved alerts

## [0.7.0] - 2026-12-23

### Added

- ✅ **Dashboard - Devices**
  - Fleet grouped by site, with the current value, state and a sparkline per device, and the safe range shaded when a reading leaves it
  - Device details with a chart by metric and time window, its limits and the last time the device was seen, reachable by link
  - Loading, error and empty states with a retry, and cards that work with keyboard, screen readers and voice control
- ✅ **Dashboard - Foundation**
  - React app with a header, a link to the API docs and self hosted fonts
  - A mock mode (`VITE_MOCK_API`) that runs the dashboard against an in-browser simulation of the backend

## [0.6.0] - 2026-12-22

### Added

- ✅ **API - Live**
  - Server-Sent Events stream with readings, presence and alert changes, and a heartbeat that keeps idle connections open
  - Live events shared between API replicas through Redis
- ✅ **API - Fleet**
  - Fleet summary with the devices online, open and resolved alerts and readings in the last minute

## [0.5.0] - 2026-12-22

### Added

- ✅ **API - Alerts**
  - Alerts that open when a reading leaves its safe range and close only past a hysteresis margin, with peak and last value tracking
  - At most one open alert per device and metric, guaranteed by the database
  - Paginated list of open and closed alerts, filterable by device

## [0.4.0] - 2026-12-22

### Added

- ✅ **API - Telemetry**
  - Validation of topic, payload, metric, clock and device provisioning as each reading arrives
  - BullMQ queue on Redis and idempotent storage keyed by device, `msgId` and timestamp in the TimescaleDB hypertable
  - Readings of each device processed in arrival order, and a latest value per metric that never moves backwards
  - Reading series per device and for the whole fleet over 15 minutes, 1 hour or 24 hours, downsampled with `time_bucket`
- ✅ **API - Devices**
  - Last seen time updated from the stored readings

### Changed

- ✅ **API - Health**
  - The health check also reports Redis and answers 503 when it is down
- ✅ **API - Configuration**
  - `REDIS_URL` is now required to start the API

## [0.3.0] - 2026-12-22

### Added

- ✅ **API - Devices**
  - Fleet list and device detail endpoints, with the latest values, threshold rules and open alert count of each device
  - Device ids validated on every route, answering `INVALID_DEVICE_ID` when malformed
  - Presence from the retained status topic and the Last Will, applied in order per device, retried when the database fails and written only when it really changes
- ✅ **API - Database**
  - Idempotent seed with the demo fleet and its threshold rules

### Changed

- ✅ **API - Build**
  - The API entrypoint moves to `dist/src/main.js`, next to the compiled seed

## [0.2.0] - 2026-12-21

### Added

- ✅ **Broker**
  - Mosquitto without anonymous access, a password file generated at start and an ACL per device
- ✅ **API - Foundation**
  - NestJS app that serves HTTP and consumes MQTT, with a global prefix, a validation pipe and errors answered with stable codes and a correlation id
  - Environment validated with zod at boot, and CORS, logger and MQTT settings read through config factories
  - MQTT 5 consumer with a persistent session, a stable client id per replica and a connection status
- ✅ **API - Database**
  - Prisma 7 with the pg adapter and per module schema files for devices, alerts and telemetry
  - Migrations with a TimescaleDB hypertable for telemetry, retention and compression, a partial unique index for open alerts and an index for the closed history
- ✅ **API - Health and docs**
  - Health check for the database and MQTT that answers 503 when one is down and never hangs on a silent database
  - OpenAPI docs at `/api/docs`
- ✅ **Delivery**
  - CI generates the Prisma client and runs the API controller e2e suite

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

[Unreleased]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.13.0...HEAD
[0.13.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.10.2...v0.11.0
[0.10.2]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.10.1...v0.10.2
[0.10.1]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/lean0mar/iot-fleet-monitor/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/lean0mar/iot-fleet-monitor/releases/tag/v0.1.0

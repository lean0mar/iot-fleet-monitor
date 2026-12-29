# 📡 IoT Fleet Monitor

[![CI](https://github.com/lean0mar/iot-fleet-monitor/actions/workflows/ci.yml/badge.svg)](https://github.com/lean0mar/iot-fleet-monitor/actions/workflows/ci.yml)
![License](https://img.shields.io/badge/license-MIT-blue)

A real-time monitor for a fleet of cold rooms and sensors. Simulated devices publish telemetry over **MQTT**, a **NestJS** backend ingests it idempotently into **TimescaleDB**, tracks who is online through MQTT's **Last Will**, raises **threshold alerts with hysteresis**, sends **commands** back to the devices and tracks their answers, and a **React** dashboard shows it all live. The whole system starts with one command.

![The dashboard while a cold room goes above 8 °C and the loading dock loses power](docs/media/demo.gif)

```bash
git clone https://github.com/lean0mar/iot-fleet-monitor.git
cd iot-fleet-monitor
docker compose up
```

Open **http://localhost:8080**. Within a minute, _Cold room 3_ climbs above 8 °C, turns red and opens an alert; a few seconds later the _Loading dock_ loses power and goes offline. Both recover on their own, and the story repeats every three minutes. To change how often a device reports or to reboot it, open the device and sign in with `demo` and `demo-password`. No keys or paid services involved.

The first run downloads and builds the images, which takes from two to seven minutes depending on the machine and the connection. After that it starts in seconds.

**No Docker?** The dashboard also runs on its own against an in-browser simulation of the backend: same fleet, same scripted story, same alert rule, same response shapes.

```bash
corepack enable && pnpm install
pnpm --filter @fleet/contracts build
echo "VITE_MOCK_API=true" > apps/web/.env.local
pnpm --filter @fleet/web dev   # http://localhost:5173
```

---

## 🧭 What you are looking at

|                                                                                                   |                                                                                                                           |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| ![Fleet dashboard](docs/media/dashboard.png)                                                      | ![Device details](docs/media/device-details.png)                                                                          |
| Eight devices with presence, live values and sparklines, the fleet summary and the active alerts. | A device's readings bucketed by TimescaleDB, its threshold lines, and the controls that change its interval or reboot it. |

---

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph Devices
    SIM["Simulator<br/>8 MQTT clients"]
  end
  SIM -- "telemetry QoS 0<br/>status retained + Last Will" --> MQ[(Mosquitto<br/>ACL per device)]
  MQ -- "$share/ingestion/…/telemetry/+" --> API
  MQ -- "…/status" --> API
  subgraph API["NestJS API (HTTP + MQTT hybrid)"]
    ING[Ingestion<br/>zod at the edge] --> Q[[BullMQ<br/>on Redis]]
    Q --> W[Worker] --> AL[Alerts<br/>hysteresis]
    W --> LIVE[Live stream<br/>Redis pub/sub]
    AL --> LIVE
  end
  W --> DB[(TimescaleDB<br/>hypertable)]
  AL --> DB
  LIVE -- "Server-Sent Events" --> NG[nginx]
  NG --> WEB[React dashboard]
  WEB -- "REST /api" --> NG
```

- **Monorepo with pnpm workspaces.** `@fleet/contracts` holds the MQTT topic catalog, the zod payload contracts, the demo fleet and the API types, so the simulator, the backend and the dashboard cannot drift apart without the build failing.
- **The backend is a hybrid NestJS app:** one process serves HTTP and consumes MQTT, organized by domain (`devices`, `telemetry`, `alerts`, `live`, `fleet`, `health`) with controller, service, repository and mapper layers.
- **The dashboard never talks to the broker.** It reads REST for the initial state and receives changes through Server-Sent Events that update the TanStack Query cache in place.

---

## 🧠 Design decisions

| Problem                                                                        | Decision                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MQTT delivers **at least once**, so duplicates are normal                      | Every reading carries a `msgId`; the hypertable's primary key is `(deviceId, msgId, recordedAt)` and inserts use `ON CONFLICT DO NOTHING`. The BullMQ job id is built from the device and the `msgId`, so most duplicates are not even queued twice.              |
| Devices are **untrusted**                                                      | Identity comes from the topic, which the broker ACL guarantees, never from the payload. Each payload is parsed with a zod contract; invalid payloads, unknown metrics, unsynced clocks and unprovisioned devices are logged and dropped, never thrown.            |
| Knowing a device is **offline** without polling                                | Each device publishes a retained `online` and registers a retained `offline` as its **Last Will**. When the connection dies, the broker announces it. The simulator's power loss kills the socket without a DISCONNECT to exercise exactly that.                  |
| A value **hovering at the threshold** would open and close alerts all the time | Alerts open as soon as a value leaves its range, but only close once it is back inside by a hysteresis margin (8 °C opens, 7.5 °C closes). A partial unique index guarantees one open alert per device and metric.                                                |
| Scaling consumers                                                              | Telemetry uses an **MQTT 5 shared subscription** (`$share/ingestion/…`), so replicas split the load. Status stays unshared, because retained messages are never delivered to shared subscriptions and a restarted backend needs every device's last status.       |
| Several API replicas, each with its own dashboards                             | Live events travel through **Redis pub/sub**, so every dashboard sees what any replica processed. Publishing never blocks the telemetry job.                                                                                                                      |
| Late readings after a reconnect                                                | The latest value per metric only moves forward (`WHERE recordedAt < EXCLUDED.recordedAt`), and alert evaluation skips readings older than the latest one.                                                                                                         |
| Charts over a day of data                                                      | `TelemetryReading` is a **TimescaleDB hypertable**; series are downsampled on the fly with `time_bucket` (10 s for 15 minutes, 10 min for 24 hours).                                                                                                              |
| Decoupling the broker from the database                                        | The MQTT handler only validates and enqueues; a single BullMQ worker stores readings in order, with retries and exponential backoff.                                                                                                                              |
| Orders that must run **once, and soon**, or not at all                         | A command is stored before it is published, never retained, and expires after 30 seconds in the broker, on the device and in the database. Only a pending command can change, so a repeated or late answer does nothing. An offline device rejects it right away. |
| Anyone can **watch**, only some can **act**                                    | Commands need a session. It lives in Redis under the hash of its token, so signing out really ends it, and travels in an `HttpOnly`, `SameSite=Strict` cookie. Five failed attempts make a client wait a minute.                                                  |
| Telling the team without **slowing down** the fleet                            | Each alert that opens or closes queues a message for the webhook, and a separate worker sends it with up to ten attempts, waiting longer each time. A message can arrive twice, so it carries a stable id; what the webhook rejects is kept to send it again.     |

---

## 🧰 Tech stack

| Area       | Technology                                                                                |
| ---------- | ----------------------------------------------------------------------------------------- |
| Language   | TypeScript 7 in strict mode, Node.js 24                                                   |
| Backend    | NestJS 12 (ESM), `@nestjs/microservices` MQTT transport, Swagger, nestjs-pino             |
| Messaging  | MQTT 5 with Eclipse Mosquitto 2, MQTT.js 5                                                |
| Data       | PostgreSQL 17 with TimescaleDB, Prisma 7 with the `pg` driver adapter                     |
| Queue      | BullMQ 6 on Redis 8                                                                       |
| Validation | zod 4 for device payloads and env, class-validator for HTTP queries                       |
| Frontend   | React 19, Vite 8, TanStack Query 5, React Router 8, Zustand 5, Tailwind CSS 4, Recharts 3 |
| Testing    | Vitest 5, Testing Library, MSW 3, Supertest, Playwright                                   |
| Tooling    | pnpm 11 workspaces, Biome 2, SWC                                                          |
| Delivery   | Docker multi-stage builds, Docker Compose, nginx, GitHub Actions                          |

---

## 📁 Project structure

```
iot-fleet-monitor/
├── apps/
│   ├── api/                 # NestJS: MQTT ingestion, presence, alerts, REST, SSE
│   │   ├── prisma/          # migrations (hypertable and partial index are hand-written SQL)
│   │   ├── src/
│   │   │   ├── devices/     # registry, presence from status + Last Will
│   │   │   ├── telemetry/   # MQTT edge, BullMQ worker, idempotent storage, time_bucket series
│   │   │   ├── alerts/      # threshold rules, hysteresis, alert history
│   │   │   ├── live/        # Server-Sent Events, shared between replicas through Redis
│   │   │   ├── fleet/       # headline numbers
│   │   │   └── health/      # database, Redis and MQTT checks
│   │   └── test/            # controller tests, and integration against the real broker and database
│   ├── simulator/           # 8 virtual devices and the scripted demo story
│   └── web/                 # React dashboard (modules/core, devices, alerts, fleet, live)
├── packages/contracts/      # topic catalog, zod contracts, demo fleet, API types
├── infra/
│   ├── mosquitto/           # broker config, ACL, credentials generated at start
│   └── nginx/               # static dashboard, API and unbuffered live stream proxy
├── e2e/                     # Playwright against docker compose
└── docker-compose.yml
```

---

## 🔌 Interfaces

**MQTT topics** (`v1/{tenant}/devices/{deviceId}/…`):

| Topic                                         | Direction      | QoS | Retained |
| --------------------------------------------- | -------------- | --- | -------- |
| `telemetry/{metric}`                          | device → cloud | 0   | no       |
| `status` (`online` / `offline` via Last Will) | device → cloud | 1   | yes      |
| `commands/{name}`                             | cloud → device | 1   | never    |
| `commands/{name}/ack`                         | device → cloud | 1   | no       |

**HTTP API** (prefix `/api`, interactive docs at **http://localhost:8080/api/docs**):

| Method | Path                                                 | Returns                                                                                                          |
| ------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| GET    | `/devices`                                           | The fleet with presence, latest values, rules and open alert count                                               |
| GET    | `/devices/:id`                                       | One device                                                                                                       |
| GET    | `/devices/:id/readings?metric=&window=15m\|1h\|24h`  | Bucketed series (avg, min, max)                                                                                  |
| GET    | `/devices/:id/commands`                              | The last ten commands of a device with their result                                                              |
| POST   | `/devices/:id/commands`                              | Sends `set-interval` (with `intervalMs`) or `reboot`; needs a session and answers `202` with the command pending |
| GET    | `/readings?metric=&window=15m\|1h\|24h`              | Bucketed series of the whole fleet                                                                               |
| GET    | `/alerts?status=open\|closed&deviceId=&page=&limit=` | Open alerts or the closed history, paginated                                                                     |
| GET    | `/fleet/summary`                                     | Devices, online, open and resolved alerts, readings in the last minute                                           |
| GET    | `/session`                                           | The current session, with null fields when there is none                                                         |
| POST   | `/session`                                           | Signs in with `username` and `password`                                                                          |
| DELETE | `/session`                                           | Signs out                                                                                                        |
| GET    | `/notifications/failed`                              | Alert notifications the webhook did not accept; needs a session                                                  |
| POST   | `/notifications/failed/retry`                        | Sends them again; needs a session                                                                                |
| GET    | `/live`                                              | Server-Sent Events: `reading`, `presence`, `alert-opened`, `alert-closed`, `command-changed`                     |
| GET    | `/health`                                            | Database, Redis and MQTT status                                                                                  |

Errors share one shape: `{ "statusCode": 404, "code": "DEVICE_NOT_FOUND", "message": "Device not found", "correlationId": "…" }`.

---

## 🧪 Testing

| Layer       | What it proves                                                                                                                                                                                                                                          | Where                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Unit        | Topic parsing, payload contracts, hysteresis (including a flapping sequence), edge validation, the demo scenario                                                                                                                                        | `*.spec.ts`, `*.test.ts`      |
| Screen      | The dashboard rendered with its providers, network faked with MSW, live events pushed by hand                                                                                                                                                           | `apps/web/src/screens`        |
| Controllers | Every HTTP route on a minimal Nest app with the real validation and error format, service mocked                                                                                                                                                        | `apps/api/test/*.e2e-spec.ts` |
| Integration | Device → Mosquitto → NestJS → BullMQ → TimescaleDB: duplicates stored once, invalid payloads dropped, an alert opening and closing, Last Will flipping presence, a command reaching the device and its answer coming back, the webhook with its retries | `apps/api/test/*.int-spec.ts` |
| End to end  | Playwright against `docker compose up`: the fleet, the scripted alert, the offline device, the details dialog, a command and a reboot and an axe check for WCAG 2.2 AA                                                                                  | `e2e/`                        |

CI runs all of them on every pull request: lint, types, unit, screen and controller tests and build, integration against real Mosquitto, TimescaleDB and Redis, and the end-to-end suite against the full Compose stack.

---

## 🛠️ Development

Requirements: Node.js 24 (`.nvmrc`), pnpm through Corepack, Docker.

```bash
corepack enable
pnpm install
pnpm --filter @fleet/contracts build
pnpm --filter @fleet/api exec prisma generate
```

Run the infrastructure in Docker and the apps on the host:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d timescaledb redis mosquitto
cp apps/api/.env.example apps/api/.env   # then set the MQTT and database passwords from .env.example
pnpm --filter @fleet/api db:deploy && pnpm --filter @fleet/api build && pnpm --filter @fleet/api db:seed
pnpm --filter @fleet/api start
pnpm --filter @fleet/simulator build && MQTT_URL=mqtt://localhost:1883 DEVICE_PASSWORD=device-demo-password pnpm --filter @fleet/simulator start
pnpm --filter @fleet/web dev            # http://localhost:5173, proxies /api to :3000
```

| Script                        | What it does                                             |
| ----------------------------- | -------------------------------------------------------- |
| `pnpm build`                  | Builds contracts first, then every app                   |
| `pnpm lint` / `pnpm lint:fix` | Biome lint and format check / apply                      |
| `pnpm typecheck`              | `tsc --noEmit` in every package                          |
| `pnpm test`                   | Unit and screen tests in every package                   |
| `pnpm test:api-e2e`           | API controller tests                                     |
| `pnpm test:integration`       | API integration tests (needs the infrastructure running) |
| `pnpm test:e2e`               | Playwright against `http://localhost:8080`               |

---

## ⚙️ Configuration

`docker compose up` works with demo defaults. To change them, copy `.env.example` to `.env`:

| Section     | Keys                                                                |
| ----------- | ------------------------------------------------------------------- |
| Server      | `WEB_PORT`, `LOG_LEVEL`                                             |
| Demo user   | `DEMO_USERNAME`, `DEMO_PASSWORD`, `SESSION_COOKIE_SECURE`           |
| Database    | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`                 |
| MQTT broker | `MQTT_BACKEND_USERNAME`, `MQTT_BACKEND_PASSWORD`, `DEVICE_PASSWORD` |
| Webhook     | `ALERT_WEBHOOK_URL`                                                 |
| Simulator   | `TELEMETRY_INTERVAL_MS`, `SCENARIO_CYCLE_SECONDS`                   |

Set `ALERT_WEBHOOK_URL` to the address of a Discord or Slack incoming webhook, or of any service that accepts JSON, to get a message when an alert opens or closes. It is empty by default because the demo story opens an alert every three minutes, around 40 messages an hour.

> The defaults are demo credentials for a local stack. To show it on the internet, set your own `DEMO_PASSWORD` and `SESSION_COOKIE_SECURE=true` behind HTTPS. A real deployment would also use TLS on 8883, one secret per device and the broker's dynamic security instead of a password file.

Port 1883 is published so you can watch the traffic with any MQTT client, for example `mosquitto_sub -h localhost -u iot-backend -P backend-demo-password -t 'v1/#' -v`.

---

## 🗺️ Roadmap

- [x] Simulator, idempotent ingestion, presence, threshold alerts, live dashboard, Docker Compose, tests and CI
- [x] Commands to devices from the dashboard (`set-interval`, `reboot`) with acks
- [x] Light login: watching stays public, commands need a session
- [ ] Threshold changes from the dashboard
- [x] Alert webhook through BullMQ with retries, keeping what could not be delivered
- [ ] ESP32 firmware speaking the same MQTT contract

---

## 📄 License

[MIT](LICENSE) © Leandro Martinez

CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "AlertKind" AS ENUM ('HIGH', 'LOW');

CREATE TYPE "DeviceKind" AS ENUM ('COLD_ROOM', 'FREEZER', 'AMBIENT');

CREATE TABLE "AlertRule" (
    "id" UUID NOT NULL,
    "deviceId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "min" DOUBLE PRECISION,
    "max" DOUBLE PRECISION,
    "hysteresis" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "AlertRule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Alert" (
    "id" UUID NOT NULL,
    "deviceId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "kind" "AlertKind" NOT NULL,
    "threshold" DOUBLE PRECISION NOT NULL,
    "peakValue" DOUBLE PRECISION NOT NULL,
    "lastValue" DOUBLE PRECISION NOT NULL,
    "openedAt" TIMESTAMPTZ(3) NOT NULL,
    "closedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Device" (
    "id" TEXT NOT NULL,
    "tenant" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "kind" "DeviceKind" NOT NULL,
    "online" BOOLEAN NOT NULL DEFAULT false,
    "statusChangedAt" TIMESTAMPTZ(3),
    "lastSeenAt" TIMESTAMPTZ(3),
    "telemetryIntervalMs" INTEGER NOT NULL DEFAULT 2000,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TelemetryReading" (
    "deviceId" TEXT NOT NULL,
    "msgId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "unit" TEXT,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL,
    "receivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TelemetryReading_pkey" PRIMARY KEY ("deviceId","msgId","recordedAt")
);

CREATE TABLE "DeviceMetricLatest" (
    "deviceId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "DeviceMetricLatest_pkey" PRIMARY KEY ("deviceId","metric")
);

CREATE UNIQUE INDEX "AlertRule_deviceId_metric_key" ON "AlertRule"("deviceId", "metric");

CREATE INDEX "Alert_deviceId_closedAt_idx" ON "Alert"("deviceId", "closedAt");

CREATE INDEX "Alert_openedAt_idx" ON "Alert"("openedAt" DESC);

CREATE INDEX "Device_tenant_idx" ON "Device"("tenant");

CREATE INDEX "TelemetryReading_deviceId_metric_recordedAt_idx" ON "TelemetryReading"("deviceId", "metric", "recordedAt" DESC);

ALTER TABLE "AlertRule" ADD CONSTRAINT "AlertRule_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Alert" ADD CONSTRAINT "Alert_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DeviceMetricLatest" ADD CONSTRAINT "DeviceMetricLatest_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "Alert_one_open_per_metric" ON "Alert"("deviceId", "metric") WHERE "closedAt" IS NULL;

CREATE EXTENSION IF NOT EXISTS timescaledb;
SELECT create_hypertable('"TelemetryReading"', by_range('recordedAt', INTERVAL '1 day'));

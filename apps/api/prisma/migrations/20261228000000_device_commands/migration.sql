CREATE TYPE "CommandName" AS ENUM ('SET_INTERVAL', 'REBOOT');

CREATE TYPE "CommandStatus" AS ENUM ('PENDING', 'DONE', 'FAILED', 'EXPIRED');

CREATE TABLE "DeviceCommand" (
    "id" UUID NOT NULL,
    "deviceId" TEXT NOT NULL,
    "name" "CommandName" NOT NULL,
    "intervalMs" INTEGER,
    "status" "CommandStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "issuedAt" TIMESTAMPTZ(3) NOT NULL,
    "resolvedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "DeviceCommand_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DeviceCommand_deviceId_issuedAt_idx" ON "DeviceCommand"("deviceId", "issuedAt" DESC);

CREATE INDEX "DeviceCommand_status_issuedAt_idx" ON "DeviceCommand"("status", "issuedAt");

ALTER TABLE "DeviceCommand" ADD CONSTRAINT "DeviceCommand_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

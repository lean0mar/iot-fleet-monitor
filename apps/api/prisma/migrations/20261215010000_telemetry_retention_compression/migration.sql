ALTER TABLE "TelemetryReading" SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = '"deviceId","metric"',
    timescaledb.compress_orderby = '"recordedAt" DESC, "msgId"'
);

SELECT add_compression_policy('"TelemetryReading"', INTERVAL '1 day', if_not_exists => true);

SELECT add_retention_policy('"TelemetryReading"', INTERVAL '7 days', if_not_exists => true);

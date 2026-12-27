#!/bin/sh
set -eu

PASSWD_FILE=/mosquitto/config/passwd

mosquitto_passwd -c -b "$PASSWD_FILE" "$MQTT_BACKEND_USERNAME" "$MQTT_BACKEND_PASSWORD"
for device_id in $(echo "$DEVICE_IDS" | tr ',' ' '); do
  mosquitto_passwd -b "$PASSWD_FILE" "$device_id" "$DEVICE_PASSWORD"
done

chown mosquitto:mosquitto "$PASSWD_FILE"
chmod 0700 "$PASSWD_FILE"

exec /docker-entrypoint.sh "$@"

import type { MQTT_CLIENT_ROLES, MQTT_STATUS } from '../constants/mqtt.constants.js';

export type MqttConnectionStatus = (typeof MQTT_STATUS)[keyof typeof MQTT_STATUS];
export type MqttClientRole = (typeof MQTT_CLIENT_ROLES)[keyof typeof MQTT_CLIENT_ROLES];

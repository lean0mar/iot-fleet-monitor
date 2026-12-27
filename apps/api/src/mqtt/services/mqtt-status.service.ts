import { Injectable } from '@nestjs/common';
import { MQTT_STATUS } from '../constants/mqtt.constants.js';
import type { MqttConnectionStatus } from '../types/mqtt.types.js';

@Injectable()
export class MqttStatusService {
  private status: MqttConnectionStatus = MQTT_STATUS.Disconnected;

  update(status: MqttConnectionStatus): void {
    this.status = status;
  }

  get current(): MqttConnectionStatus {
    return this.status;
  }

  get isConnected(): boolean {
    return this.status === MQTT_STATUS.Connected;
  }
}

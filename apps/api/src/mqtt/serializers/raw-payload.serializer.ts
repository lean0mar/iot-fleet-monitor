import { MqttRecord, type ReadPacket, type Serializer } from '@nestjs/microservices';

export class RawPayloadSerializer implements Serializer<ReadPacket, string> {
  serialize({ data }: ReadPacket): string {
    return JSON.stringify(data instanceof MqttRecord ? data.data : data);
  }
}

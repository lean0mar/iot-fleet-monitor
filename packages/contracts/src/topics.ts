export const TOPIC_VERSION = 'v1';

export const DEVICE_CHANNELS = { Telemetry: 'telemetry', Status: 'status', Commands: 'commands' } as const;
export type DeviceChannel = (typeof DEVICE_CHANNELS)[keyof typeof DEVICE_CHANNELS];

const CHANNEL_SET: ReadonlySet<string> = new Set(Object.values(DEVICE_CHANNELS));

const ACK_SEGMENT = 'ack';
const DEVICES_SEGMENT = 'devices';
const SINGLE_LEVEL_WILDCARD = '+';

const SEGMENT = '[a-z0-9]+(?:-[a-z0-9]+)*';
const DEVICE_TOPIC_REGEX = new RegExp(
  `^${TOPIC_VERSION}/(${SEGMENT})/${DEVICES_SEGMENT}/(${SEGMENT})/(${Object.values(DEVICE_CHANNELS).join('|')})(?:/(${SEGMENT}))?(/${ACK_SEGMENT})?$`,
);

export const IDENTIFIER_REGEX = new RegExp(`^${SEGMENT}$`);

export interface IDeviceTopicAddress {
  tenant: string;
  deviceId: string;
  channel: DeviceChannel;
  name: string | null;
  isAck: boolean;
}

const isDeviceChannel = (value: string): value is DeviceChannel => CHANNEL_SET.has(value);

export const parseDeviceTopic = (topic: string): IDeviceTopicAddress | null => {
  const match = DEVICE_TOPIC_REGEX.exec(topic);
  if (!match) return null;

  const [, tenant, deviceId, channel, name, ack] = match;
  if (!tenant || !deviceId || !channel || !isDeviceChannel(channel)) return null;

  const address: IDeviceTopicAddress = {
    tenant,
    deviceId,
    channel,
    name: name ?? null,
    isAck: ack !== undefined,
  };

  const hasName = address.name !== null;
  if (address.channel === DEVICE_CHANNELS.Status) return hasName || address.isAck ? null : address;
  if (address.channel === DEVICE_CHANNELS.Telemetry) return hasName && !address.isAck ? address : null;
  return hasName ? address : null;
};

const deviceRoot = (tenant: string, deviceId: string): string =>
  `${TOPIC_VERSION}/${tenant}/${DEVICES_SEGMENT}/${deviceId}`;

export const DEVICE_CHANNEL_PATHS = {
  telemetry: (deviceId: string, metric: string): string => `${deviceId}/${DEVICE_CHANNELS.Telemetry}/${metric}`,
} as const;

export const DEVICE_TOPICS = {
  telemetry: (tenant: string, deviceId: string, metric: string): string =>
    `${TOPIC_VERSION}/${tenant}/${DEVICES_SEGMENT}/${DEVICE_CHANNEL_PATHS.telemetry(deviceId, metric)}`,
  status: (tenant: string, deviceId: string): string => `${deviceRoot(tenant, deviceId)}/${DEVICE_CHANNELS.Status}`,
  command: (tenant: string, deviceId: string, name: string): string =>
    `${deviceRoot(tenant, deviceId)}/${DEVICE_CHANNELS.Commands}/${name}`,
  commandAck: (tenant: string, deviceId: string, name: string): string =>
    `${deviceRoot(tenant, deviceId)}/${DEVICE_CHANNELS.Commands}/${name}/${ACK_SEGMENT}`,
} as const;

export const INGESTION_SHARE_GROUP = 'ingestion';

const ANY_DEVICE_ROOT = deviceRoot(SINGLE_LEVEL_WILDCARD, SINGLE_LEVEL_WILDCARD);

export const BACKEND_SUBSCRIPTIONS = {
  TELEMETRY: `$share/${INGESTION_SHARE_GROUP}/${ANY_DEVICE_ROOT}/${DEVICE_CHANNELS.Telemetry}/${SINGLE_LEVEL_WILDCARD}`,
  STATUS: `${ANY_DEVICE_ROOT}/${DEVICE_CHANNELS.Status}`,
  COMMAND_ACKS: `$share/${INGESTION_SHARE_GROUP}/${ANY_DEVICE_ROOT}/${DEVICE_CHANNELS.Commands}/${SINGLE_LEVEL_WILDCARD}/${ACK_SEGMENT}`,
} as const;

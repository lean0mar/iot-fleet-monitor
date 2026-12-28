export const DOMAIN_EVENTS = {
  ReadingStored: 'telemetry.reading-stored',
  PresenceChanged: 'device.presence-changed',
  AlertOpened: 'alert.opened',
  AlertClosed: 'alert.closed',
  CommandChanged: 'command.changed',
} as const;

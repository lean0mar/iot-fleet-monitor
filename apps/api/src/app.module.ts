import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';
import { AlertsModule } from '@api/alerts/alerts.module.js';
import { CommandsModule } from '@api/commands/commands.module.js';
import { getLoggerConfig, getRedisConfig, validateEnv } from '@api/config/index.js';
import { DevicesModule } from '@api/devices/devices.module.js';
import { FleetModule } from '@api/fleet/fleet.module.js';
import { HealthModule } from '@api/health/health.module.js';
import { LiveModule } from '@api/live/live.module.js';
import { MqttModule } from '@api/mqtt/mqtt.module.js';
import { NotificationsModule } from '@api/notifications/notifications.module.js';
import { PrismaModule } from '@api/prisma/prisma.module.js';
import { SessionsModule } from '@api/sessions/sessions.module.js';
import { TelemetryModule } from '@api/telemetry/telemetry.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggerModule.forRootAsync({ inject: [ConfigService], useFactory: getLoggerConfig }),
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({ connection: getRedisConfig(configService) }),
    }),
    PrismaModule,
    MqttModule,
    DevicesModule,
    TelemetryModule,
    AlertsModule,
    SessionsModule,
    CommandsModule,
    NotificationsModule,
    FleetModule,
    LiveModule,
    HealthModule,
  ],
})
export class AppModule {}

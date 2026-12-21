import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { getLoggerConfig, validateEnv } from '@api/config/index.js';
import { HealthModule } from '@api/health/health.module.js';
import { MqttModule } from '@api/mqtt/mqtt.module.js';
import { PrismaModule } from '@api/prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggerModule.forRootAsync({ inject: [ConfigService], useFactory: getLoggerConfig }),
    PrismaModule,
    MqttModule,
    HealthModule,
  ],
})
export class AppModule {}

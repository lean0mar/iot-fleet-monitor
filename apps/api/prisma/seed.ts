import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { DEMO_FLEET, DEMO_TENANT } from '@fleet/contracts';
import { DevicesMapper } from '@api/devices/mappers/devices.mapper.js';
import { PrismaClient } from '@api/generated/prisma/client.js';
import { SEED_LOGGER_CONTEXT, SEED_MESSAGES } from '@api/prisma/constants/seed.constants.js';

const seed = async (): Promise<void> => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error(SEED_MESSAGES.MISSING_DATABASE_URL);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    for (const device of DEMO_FLEET) {
      const fields = {
        tenant: DEMO_TENANT,
        name: device.name,
        location: device.location,
        kind: DevicesMapper.toDbKind(device.kind),
      };
      await prisma.$transaction(async (tx) => {
        await tx.device.upsert({ where: { id: device.id }, create: { id: device.id, ...fields }, update: fields });

        for (const rule of device.rules) {
          const values = { min: rule.min, max: rule.max, hysteresis: rule.hysteresis };
          await tx.alertRule.upsert({
            where: { deviceId_metric: { deviceId: device.id, metric: rule.metric } },
            create: { deviceId: device.id, metric: rule.metric, ...values },
            update: values,
          });
        }
      });
    }
    new Logger(SEED_LOGGER_CONTEXT).log(SEED_MESSAGES.SEEDED(DEMO_FLEET.length));
  } finally {
    await prisma.$disconnect();
  }
};

await seed();

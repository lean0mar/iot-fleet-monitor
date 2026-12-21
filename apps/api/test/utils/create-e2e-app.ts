import 'reflect-metadata';
import type { INestApplication, Provider, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { applyHttpConventions } from '@api/bootstrap/index.js';

export const createE2eApp = async (controller: Type, providers: Provider[]): Promise<INestApplication> => {
  const moduleRef = await Test.createTestingModule({ controllers: [controller], providers }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  applyHttpConventions(app);
  await app.init();
  return app;
};

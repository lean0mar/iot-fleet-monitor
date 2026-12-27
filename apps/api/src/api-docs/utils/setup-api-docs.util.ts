import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_DOCS, TAG_DESCRIPTIONS } from '../constants/index.js';
import { readApiVersion } from './read-api-version.util.js';

export const setupApiDocs = (app: INestApplication, prefix: string): void => {
  const builder = new DocumentBuilder()
    .setTitle(API_DOCS.TITLE)
    .setDescription(API_DOCS.DESCRIPTION)
    .setVersion(readApiVersion());
  for (const [name, description] of Object.entries(TAG_DESCRIPTIONS)) builder.addTag(name, description);
  SwaggerModule.setup(`${prefix}/${API_DOCS.PATH}`, app, SwaggerModule.createDocument(app, builder.build()));
};

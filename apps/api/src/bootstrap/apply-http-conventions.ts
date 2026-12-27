import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { API_PREFIX } from '@api/common/constants/index.js';
import { HttpExceptionFilter } from '@api/common/filters/http-exception.filter.js';
import { toValidationException } from '@api/common/utils/index.js';

export const applyHttpConventions = (app: INestApplication): void => {
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: toValidationException,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
};

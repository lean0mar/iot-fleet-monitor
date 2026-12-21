import type { ValidationError } from '@nestjs/common';
import { COMMON_ERRORS } from '../constants/index.js';
import { AppException } from '../exceptions/app.exception.js';
import type { IAppError } from '../interfaces/index.js';

export const collectConstraintMessages = (errors: ValidationError[]): string[] =>
  errors.flatMap((error) => [
    ...Object.values(error.constraints ?? {}),
    ...collectConstraintMessages(error.children ?? []),
  ]);

const isAppError = (value: unknown): value is IAppError =>
  typeof value === 'object' &&
  value !== null &&
  'status' in value &&
  typeof value.status === 'number' &&
  'code' in value &&
  typeof value.code === 'string' &&
  'message' in value &&
  typeof value.message === 'string';

export const findCatalogError = (errors: ValidationError[]): IAppError | undefined => {
  for (const error of errors) {
    const contexts: unknown[] = Object.values(error.contexts ?? {});
    const catalogError = contexts.find(isAppError) ?? findCatalogError(error.children ?? []);
    if (catalogError) return catalogError;
  }
  return undefined;
};

export const toValidationException = (errors: ValidationError[]): AppException => {
  const catalogError = findCatalogError(errors);
  if (catalogError) return new AppException(catalogError);
  return new AppException({
    ...COMMON_ERRORS.VALIDATION,
    message: collectConstraintMessages(errors).join('; ') || COMMON_ERRORS.VALIDATION.message,
  });
};

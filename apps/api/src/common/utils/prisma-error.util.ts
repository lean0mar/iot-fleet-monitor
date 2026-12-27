import { Prisma } from '@api/generated/prisma/client.js';
import { PRISMA_UNIQUE_VIOLATION_CODE } from '../constants/index.js';

export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === PRISMA_UNIQUE_VIOLATION_CODE;

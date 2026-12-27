import { DEFAULT_PAGE_LIMIT } from '../constants/index.js';
import type { SchemaObject } from './schema-object.type.js';

export const buildPaginatedSchema = (itemSchema: SchemaObject): SchemaObject => ({
  type: 'object',
  properties: {
    items: { type: 'array', items: itemSchema },
    total: { type: 'integer', example: 42 },
    page: { type: 'integer', example: 1 },
    limit: { type: 'integer', example: DEFAULT_PAGE_LIMIT },
    totalPages: { type: 'integer', example: 3 },
  },
});

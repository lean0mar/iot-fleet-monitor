import type { IPaginatedResponse } from '@fleet/contracts';
import type { IPageRequest } from '../interfaces/index.js';

export const buildPaginationResponse = <T>(
  items: T[],
  total: number,
  { page, limit }: IPageRequest,
): IPaginatedResponse<T> => ({
  items,
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
});

export const toSkip = ({ page, limit }: IPageRequest): number => (page - 1) * limit;

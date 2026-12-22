import { buildPaginationResponse, toSkip } from '../utils/index.js';

describe('pagination utils', () => {
  describe('buildPaginationResponse', () => {
    it('rounds the total pages up', () => {
      expect(buildPaginationResponse(['a'], 41, { page: 3, limit: 20 })).toEqual({
        items: ['a'],
        total: 41,
        page: 3,
        limit: 20,
        totalPages: 3,
      });
    });

    it('answers zero total pages when there is nothing to list', () => {
      expect(buildPaginationResponse([], 0, { page: 1, limit: 20 })).toMatchObject({ total: 0, totalPages: 0 });
    });

    it('answers exactly one page when the total fills it', () => {
      expect(buildPaginationResponse([], 20, { page: 1, limit: 20 }).totalPages).toBe(1);
    });
  });

  describe('toSkip', () => {
    it.each([
      [1, 20, 0],
      [2, 20, 20],
      [5, 10, 40],
    ])('skips the rows before page %i of size %i', (page, limit, skip) => {
      expect(toSkip({ page, limit })).toBe(skip);
    });
  });
});

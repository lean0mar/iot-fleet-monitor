import { TtlCache } from '../utils/index.js';

describe('TtlCache', () => {
  it('expires entries after the ttl', () => {
    const cache = new TtlCache<string>(1_000, 10);
    cache.set('a', 'value', 0);

    expect(cache.get('a', 999)).toBe('value');
    expect(cache.get('a', 1_000)).toBeUndefined();
  });

  it('keeps null values apart from misses', () => {
    const cache = new TtlCache<string | null>(1_000, 10);
    cache.set('a', null, 0);

    expect(cache.get('a', 1)).toBeNull();
    expect(cache.get('b', 1)).toBeUndefined();
  });

  it('evicts the least recently used entry when full', () => {
    const cache = new TtlCache<number>(10_000, 2);
    cache.set('a', 1, 0);
    cache.set('b', 2, 0);
    cache.get('a', 1);
    cache.set('c', 3, 2);

    expect(cache.size).toBe(2);
    expect(cache.get('a', 3)).toBe(1);
    expect(cache.get('b', 3)).toBeUndefined();
  });

  it('accepts a ttl per entry', () => {
    const cache = new TtlCache<string>(10_000, 10);
    cache.set('short', 'value', 0, 100);

    expect(cache.get('short', 99)).toBe('value');
    expect(cache.get('short', 100)).toBeUndefined();
  });
});

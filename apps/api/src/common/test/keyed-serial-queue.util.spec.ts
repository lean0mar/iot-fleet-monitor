import { KeyedSerialQueue } from '../utils/index.js';

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('KeyedSerialQueue', () => {
  it('runs the tasks of one key in the order they were queued', async () => {
    const queue = new KeyedSerialQueue();
    const order: string[] = [];

    await Promise.all([
      queue.run('a', async () => {
        await delay(20);
        order.push('a1');
      }),
      queue.run('a', async () => {
        order.push('a2');
      }),
    ]);

    expect(order).toEqual(['a1', 'a2']);
  });

  it('does not make another key wait', async () => {
    const queue = new KeyedSerialQueue();
    const order: string[] = [];

    await Promise.all([
      queue.run('a', async () => {
        await delay(20);
        order.push('a');
      }),
      queue.run('b', async () => {
        order.push('b');
      }),
    ]);

    expect(order).toEqual(['b', 'a']);
  });

  it('keeps going after a failed task and returns each result to its caller', async () => {
    const queue = new KeyedSerialQueue();

    const failed = queue.run('a', async () => {
      throw new Error('boom');
    });
    const next = queue.run('a', async () => 42);

    await expect(failed).rejects.toThrow('boom');
    await expect(next).resolves.toBe(42);
  });
});

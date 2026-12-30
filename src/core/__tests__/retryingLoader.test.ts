import { describe, expect, it, vi } from 'vitest';
import { retryingLoader } from '../retryingLoader';

describe('retryingLoader', () => {
  it('loads once and shares the result with every caller', async () => {
    const load = vi.fn(async () => 'art');
    const get = retryingLoader(load);
    const [a, b] = await Promise.all([get(), get()]);
    expect(await get()).toBe('art');
    expect([a, b]).toEqual(['art', 'art']);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('loads again after a failure', async () => {
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('art');
    const get = retryingLoader(load);
    await expect(get()).rejects.toThrow('offline');
    expect(await get()).toBe('art');
    expect(load).toHaveBeenCalledTimes(2);
  });
});

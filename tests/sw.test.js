import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

const serviceWorker = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

it('清除星星森林的舊快取，但保留目前版本與同站其他遊戲的快取', async () => {
  const cacheKeys = new Set([
    'starry-forest-v0',
    'starry-forest-v1',
    'dog-territory-v1',
    'unrelated-cache',
  ]);
  const handlers = new Map();
  const claim = vi.fn(async () => {});
  const caches = {
    keys: async () => [...cacheKeys],
    delete: vi.fn(async (key) => cacheKeys.delete(key)),
  };
  runInNewContext(serviceWorker, {
    caches,
    self: {
      addEventListener: (type, handler) => handlers.set(type, handler),
      clients: { claim },
    },
  });

  const waitUntil = vi.fn();
  handlers.get('activate')({ waitUntil });
  expect(waitUntil).toHaveBeenCalledTimes(1);
  await waitUntil.mock.calls[0][0];

  expect(caches.delete.mock.calls).toEqual([['starry-forest-v0']]);
  expect([...cacheKeys]).toEqual([
    'starry-forest-v1',
    'dog-territory-v1',
    'unrelated-cache',
  ]);
  expect(claim).toHaveBeenCalledTimes(1);
});

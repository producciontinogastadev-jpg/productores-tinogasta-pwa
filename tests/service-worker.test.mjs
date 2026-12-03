import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

async function createFetchHandler() {
  const handlers = {};
  const self = {
    location: {
      hostname: 'productores-tinogasta.vercel.app',
      origin: 'https://productores-tinogasta.vercel.app',
    },
    addEventListener: (name, handler) => {
      handlers[name] = handler;
    },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
  };
  const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');

  runInNewContext(source, {
    self,
    URL,
    Response,
    Promise,
    fetch: async () => new Response('ok', { status: 200 }),
    caches: {
      open: async () => ({ addAll: async () => {}, put: async () => {} }),
      keys: async () => [],
    },
  });

  return handlers.fetch;
}

test('does not intercept cross-origin or Vercel API GET requests', async () => {
  const handleFetch = await createFetchHandler();

  for (const url of [
    'https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/channel',
    'https://productores-tinogasta.vercel.app/api/sheets-proxy?action=buscar&q=vid',
  ]) {
    let intercepted = false;
    handleFetch({
      request: { method: 'GET', url },
      respondWith: () => {
        intercepted = true;
      },
    });

    assert.equal(intercepted, false, `unexpectedly intercepted ${url}`);
  }
});

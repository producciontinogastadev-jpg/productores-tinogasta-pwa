import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import vercelHandler, { handleSheetsProxy } from '../api/sheets-proxy.mjs';

const originalFetch = globalThis.fetch;
const originalEnvironment = {
  FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  SHEETS_WEBHOOK_URL: process.env.SHEETS_WEBHOOK_URL,
  ENABLE_SHEETS_PROXY: process.env.ENABLE_SHEETS_PROXY,
};

function configureEnvironment() {
  process.env.FIREBASE_API_KEY = 'test-api-key';
  process.env.FIREBASE_PROJECT_ID = 'test-project';
  process.env.SHEETS_WEBHOOK_URL = 'https://script.google.com/macros/s/test/exec';
  process.env.ENABLE_SHEETS_PROXY = 'true';
}

function createRequest({ method = 'POST', authorization, body, url } = {}) {
  return new Request(url || 'https://example.vercel.app/api/sheets-proxy', {
    method,
    headers: {
      ...(authorization ? { Authorization: authorization } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function mockFirebaseFetch(rol = 'ADMINISTRADOR') {
  return async (input, init = {}) => {
    const url = String(input);
    if (url.includes('identitytoolkit.googleapis.com')) {
      return new Response(JSON.stringify({ users: [{ localId: 'test-uid' }] }), { status: 200 });
    }

    if (url.includes('firestore.googleapis.com')) {
      assert.equal(init.headers.Authorization, 'Bearer test-token');
      return new Response(JSON.stringify({
        fields: {
          activo: { booleanValue: true },
          rol: { stringValue: rol },
        },
      }), { status: 200 });
    }

    return new Response(JSON.stringify({ success: true, fila: 12, tipoTramite: 'ALTA' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('keeps the Sheets proxy disabled unless explicitly enabled', async () => {
  configureEnvironment();
  delete process.env.ENABLE_SHEETS_PROXY;
  globalThis.fetch = async () => {
    throw new Error('Fetch must not be called while the Sheets proxy is disabled.');
  };

  const response = await handleSheetsProxy(createRequest({
    authorization: 'Bearer test-token',
    body: { id: 'record-1', tipoTramite: 'ALTA' },
  }));
  const result = await response.json();

  assert.equal(response.status, 404);
  assert.equal(result.success, false);
});

test('rejects a request without a Firebase session', async () => {
  configureEnvironment();
  globalThis.fetch = async () => {
    throw new Error('Fetch must not be called without a token.');
  };

  const response = await vercelHandler(createRequest({ body: { id: 'record-1', tipoTramite: 'ALTA' } }));
  assert.equal(response.status, 401);
  assert.equal((await response.json()).success, false);
});

test('blocks Sheets writes from an active agent profile', async () => {
  configureEnvironment();
  globalThis.fetch = mockFirebaseFetch('AGENTE');

  const response = await handleSheetsProxy(createRequest({
    authorization: 'Bearer test-token',
    body: { id: 'record-1', tipoTramite: 'ALTA' },
  }));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).success, false);
});

test('forwards an authenticated administrator write and returns its Sheets row', async () => {
  configureEnvironment();
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, init });

    if (url.includes('identitytoolkit.googleapis.com')) {
      return new Response(JSON.stringify({ users: [{ localId: 'test-uid' }] }), { status: 200 });
    }
    if (url.includes('firestore.googleapis.com')) {
      return new Response(JSON.stringify({
        fields: {
          activo: { booleanValue: true },
          rol: { stringValue: 'ADMINISTRADOR' },
        },
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: true, fila: 12, tipoTramite: 'ALTA' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const response = await handleSheetsProxy(createRequest({
    authorization: 'Bearer test-token',
    body: { id: 'record-1', tipoTramite: 'ALTA' },
  }));
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.success, true);
  assert.equal(result.fila, 12);
  const upstreamCall = calls.at(-1);
  assert.equal(upstreamCall.url, 'https://script.google.com/macros/s/test/exec');
  assert.equal(upstreamCall.init.method, 'POST');
  assert.equal(upstreamCall.init.headers['Content-Type'], 'text/plain;charset=utf-8');
});

test('blocks direct Sheets searches from an active agent', async () => {
  configureEnvironment();
  globalThis.fetch = mockFirebaseFetch('AGENTE');

  const response = await handleSheetsProxy(createRequest({
    method: 'GET',
    authorization: 'Bearer test-token',
    url: 'https://example.vercel.app/api/sheets-proxy?action=buscar&q=vid&limit=1000',
  }));
  const result = await response.json();

  assert.equal(response.status, 403);
  assert.equal(result.success, false);
});

test('allows an administrator to search with an enforced result limit', async () => {
  configureEnvironment();
  let upstreamUrl;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes('identitytoolkit.googleapis.com')) {
      return new Response(JSON.stringify({ users: [{ localId: 'test-uid' }] }), { status: 200 });
    }
    if (url.includes('firestore.googleapis.com')) {
      return new Response(JSON.stringify({
        fields: {
          activo: { booleanValue: true },
          rol: { stringValue: 'ADMINISTRADOR' },
        },
      }), { status: 200 });
    }
    upstreamUrl = new URL(url);
    return new Response(JSON.stringify({ success: true, productores: [], total: 0 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const response = await handleSheetsProxy(createRequest({
    method: 'GET',
    authorization: 'Bearer test-token',
    url: 'https://example.vercel.app/api/sheets-proxy?action=buscar&q=vid&limit=1000',
  }));
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.success, true);
  assert.equal(upstreamUrl.searchParams.get('action'), 'buscar');
  assert.equal(upstreamUrl.searchParams.get('q'), 'vid');
  assert.equal(upstreamUrl.searchParams.get('limit'), '50');
});

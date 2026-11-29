// ORDER_MODE=whatsapp: a catalog. The menu answers, orders are off, and the page knows the mode.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

async function start(env) {
  const port = 19000 + Math.floor(Math.random() * 1000);
  const srv = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, PORT: String(port), DATA_DIR: mkdtempSync(join(tmpdir(), 'taq-')), ...env } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('lista') && r()));
  return { srv, base: `http://127.0.0.1:${port}` };
}

test('whatsapp mode: catalog only', async () => {
  const { srv, base } = await start({ ORDER_MODE: 'whatsapp' });
  try {
    assert.equal((await (await fetch(`${base}/api/config`)).json()).orderMode, 'whatsapp');
    assert.ok((await (await fetch(`${base}/api/menu`)).json()).length > 0);
    assert.equal((await fetch(`${base}/health`)).status, 200);
    const r = await fetch(`${base}/api/orders`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ customer: { name: 'Mia', phone: '5512345678' }, mode: 'recoger', branch: 'Centro', items: [{ id: 'pastor', qty: 1 }] }) });
    assert.equal(r.status, 404);
    assert.match((await r.json()).error, /WhatsApp/);
    assert.equal((await fetch(`${base}/api/orders`)).status, 404);
  } finally { srv.kill(); }
});

test('online is the default mode', async () => {
  const { srv, base } = await start({ ORDER_MODE: '' });
  try {
    assert.equal((await (await fetch(`${base}/api/config`)).json()).orderMode, 'online');
  } finally { srv.kill(); }
});

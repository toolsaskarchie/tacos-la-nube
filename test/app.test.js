// Smoke test: start the server on a free port with a temp data dir, place an order, advance it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('order flow', async () => {
  const port = 18000 + Math.floor(Math.random() * 1000);
  const srv = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, PORT: String(port), DATA_DIR: mkdtempSync(join(tmpdir(), 'taq-')) } });
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('lista') && r()));
  const base = `http://127.0.0.1:${port}`;
  try {
    assert.equal((await (await fetch(`${base}/health`)).json()).ok, true);
    for (const [path, type] of [['/favicon.svg', 'image/svg+xml'], ['/favicon.ico', 'image/x-icon'], ['/apple-touch-icon.png', 'image/png']]) {
      const f = await fetch(`${base}${path}`);
      assert.equal(f.status, 200, path);
      assert.equal(f.headers.get('content-type'), type, path);
    }
    const menu = await (await fetch(`${base}/api/menu`)).json();
    assert.ok(menu.length > 0);
    const r = await fetch(`${base}/api/orders`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ customer: { name: 'Mia', phone: '5512345678' }, mode: 'recoger', branch: 'Centro', items: [{ id: 'pastor', qty: 3 }] }) });
    assert.equal(r.status, 201);
    const o = await r.json();
    assert.equal(o.total, 225);
    const a = await (await fetch(`${base}/api/orders/${o.id}/advance`, { method: 'POST' })).json();
    assert.equal(a.status, 'En preparación');
    const bad = await fetch(`${base}/api/orders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [] }) });
    assert.equal(bad.status, 400);
    const traversal = await fetch(`${base}/..%2f..%2fetc%2fpasswd`);
    assert.notEqual(traversal.status, 200);
  } finally { srv.kill(); }
});

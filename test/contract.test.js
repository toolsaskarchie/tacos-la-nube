// The app contract (docs/contrato-app.md), checked the way Archie's smoke test does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('contract: port, health, version, JSON logs, seed, clean shutdown', async () => {
  const port = 19000 + Math.floor(Math.random() * 1000);
  const data = mkdtempSync(join(tmpdir(), 'taq-c-'));
  const env = { ...process.env, PORT: String(port), DATA_DIR: data, APP_VERSION: 'prueba-1' };

  // 5 · seed twice, no duplicates
  execFileSync(process.execPath, ['scripts/seed.js'], { env });
  const out = execFileSync(process.execPath, ['scripts/seed.js'], { env }).toString();
  assert.equal(JSON.parse(out.trim()).added, 0);

  const srv = spawn(process.execPath, ['src/server.js'], { env });
  const lines = [];
  srv.stdout.on('data', (d) => lines.push(...String(d).split('\n').filter(Boolean)));
  await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('lista') && r()));
  const base = `http://127.0.0.1:${port}`;

  // 1 + 2 · listens on PORT, health is fast and honest (after one warm-up call)
  await fetch(`${base}/health`);
  const t = Date.now();
  const h = await fetch(`${base}/health`);
  assert.equal(h.status, 200);
  assert.equal((await h.json()).ok, true);
  assert.ok(Date.now() - t < 1000);

  // 9 · version from the environment
  assert.equal((await (await fetch(`${base}/version`)).json()).version, 'prueba-1');

  // 5 · the seeded menu
  assert.equal((await (await fetch(`${base}/api/menu`)).json()).length, 13);

  // 4 · one JSON line per request with method, path, status, ms
  await new Promise((r) => setTimeout(r, 50));
  const last = JSON.parse(lines.at(-1));
  for (const k of ['method', 'path', 'status', 'ms']) assert.ok(k in last, `log line has ${k}`);

  // 8 · SIGTERM: exits cleanly
  const code = await new Promise((r) => {
    srv.on('exit', (c) => r(c));
    srv.kill('SIGTERM');
  });
  assert.equal(code, 0);
});

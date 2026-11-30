// Tacos La Nube, la taquería de Maya y Mia · one deployable app, three modules.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { router, send, readJson } from './lib/http.js';
import * as menu from './modules/menu/index.js';
import * as orders from './modules/orders/index.js';
import * as customers from './modules/customers/index.js';

const PORT = Number(process.env.PORT || 8080);
// How the taquería takes orders: 'whatsapp' (a catalog, Level 3) or 'online' (orders, tracking and kitchen, Level 4).
// Configuration, not code: in AWS it comes from Parameter Store and changes with a restart.
const ORDER_MODE = process.env.ORDER_MODE === 'whatsapp' ? 'whatsapp' : 'online';
const PUBLIC = join(process.cwd(), 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const started = Date.now();
// Which build is running: set APP_VERSION at deploy; the package version is the fallback.
const VERSION = process.env.APP_VERSION || JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')).version;

const r = router();
for (const m of ORDER_MODE === 'online' ? [menu, orders, customers] : [menu, customers]) m.routes(r);
r.get('/api/config', () => ({ status: 200, body: { orderMode: ORDER_MODE } }));
// The load balancer (World 2) checks this. Keep it cheap and honest.
r.get('/health', () => ({ status: 200, body: { ok: true, uptimeSeconds: Math.round((Date.now() - started) / 1000) } }));
// After a deploy, this says whether the new version is the one answering (World 6).
r.get('/version', () => ({ status: 200, body: { version: VERSION } }));

async function serveStatic(req, res) {
  const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  const file = join(PUBLIC, path === '/' ? 'index.html' : path);
  if (!file.startsWith(PUBLIC)) return send(res, 403, { error: 'Prohibido' });
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    send(res, 404, { error: 'No encontrado' });
  }
}

const server = createServer(async (req, res) => {
  const t = Date.now();
  try {
    const m = r.match(req.method, req.url);
    if (!m) {
      if (req.method === 'GET' && !req.url.startsWith('/api/')) return await serveStatic(req, res);
      if (ORDER_MODE === 'whatsapp' && req.url.startsWith('/api/orders')) return send(res, 404, { error: 'Los pedidos en línea están apagados: pide por WhatsApp.' });
      return send(res, 404, { error: 'No encontrado' });
    }
    const out = await m.handler({ req, params: m.params, body: () => readJson(req) });
    send(res, out.status, out.body);
  } catch (e) {
    send(res, e.status || 500, { error: e.status ? e.message : 'Algo falló en la taquería.' });
    if (!e.status) console.error(e);
  } finally {
    // One log line per request: the first thing you read in an incident (World 5).
    console.log(JSON.stringify({ method: req.method, path: req.url, status: res.statusCode, ms: Date.now() - t }));
  }
});

server.listen(PORT, () => console.log(JSON.stringify({ msg: 'Taquería lista', port: PORT, version: VERSION, orderMode: ORDER_MODE })));
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)));

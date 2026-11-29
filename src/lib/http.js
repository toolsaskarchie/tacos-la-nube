// Minimal router and JSON helpers on node:http. No framework, so learners can read every line.
export function router() {
  const routes = [];
  const add = (method, path, handler) => routes.push({ method, parts: path.split('/').filter(Boolean), handler });
  const match = (method, url) => {
    const parts = url.split('?')[0].split('/').filter(Boolean);
    for (const r of routes) {
      if (r.method !== method || r.parts.length !== parts.length) continue;
      const params = {};
      if (r.parts.every((p, i) => (p.startsWith(':') ? ((params[p.slice(1)] = decodeURIComponent(parts[i])), true) : p === parts[i])))
        return { handler: r.handler, params };
    }
    return null;
  };
  return { get: (p, h) => add('GET', p, h), post: (p, h) => add('POST', p, h), match };
}

export function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

export async function readJson(req, limit = 32_000) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > limit) throw Object.assign(new Error('Pedido demasiado grande'), { status: 413 });
  }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error('JSON inválido'), { status: 400 }); }
}

export const fail = (status, message) => Object.assign(new Error(message), { status });

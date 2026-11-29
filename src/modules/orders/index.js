// Orders module: the heart of the app. Uses menu and customers only through their exported functions,
// which is what keeps this a MODULAR monolith (and what makes splitting it later possible).
import { randomUUID } from 'node:crypto';
import { collection } from '../../lib/store.js';
import { fail } from '../../lib/http.js';
import { getItem } from '../menu/index.js';
import { findOrCreate } from '../customers/index.js';

export const STATES = ['Confirmado', 'En preparación', 'Listo para recoger', 'Recogido', 'En camino', 'Entregado'];
const BRANCHES = ['Centro'];
const orders = collection('orders');

function create({ customer, items, mode, branch }) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) throw fail(400, 'Agrega al menos un platillo.');
  const lines = items.map(({ id, qty }) => {
    const m = getItem(id);
    const q = Math.floor(Number(qty));
    if (!m || !(q >= 1 && q <= 20)) throw fail(400, `Platillo o cantidad inválida: ${id}`);
    return { id, name: m.name, qty: q, price: m.price };
  });
  if (!['recoger', 'entrega'].includes(mode)) throw fail(400, 'Elige recoger o entrega.');
  if (!BRANCHES.includes(branch)) throw fail(400, 'Sucursal desconocida.');
  const c = findOrCreate(customer || {});
  return orders.add({
    id: randomUUID().slice(0, 8),
    customerId: c.id,
    customerName: c.name,
    lines,
    total: lines.reduce((t, l) => t + l.qty * l.price, 0),
    mode,
    branch,
    status: STATES[0],
    history: [{ status: STATES[0], at: new Date().toISOString() }],
    createdAt: new Date().toISOString(),
  });
}

function advance(id) {
  const o = orders.get(id);
  if (!o) throw fail(404, 'Pedido no encontrado.');
  // Pickup orders skip the delivery states.
  const path = o.mode === 'recoger' ? STATES.slice(0, 4) : STATES.filter((s) => s !== 'Listo para recoger');
  const i = path.indexOf(o.status);
  if (i === path.length - 1) throw fail(409, 'El pedido ya terminó.');
  const status = path[i + 1];
  return orders.update(id, { status, history: [...o.history, { status, at: new Date().toISOString() }] });
}

export function routes(r) {
  r.post('/api/orders', async ({ body }) => ({ status: 201, body: create(await body()) }));
  r.get('/api/orders', () => ({ status: 200, body: orders.all().slice(-50).reverse() }));
  r.get('/api/orders/:id', ({ params }) => {
    const o = orders.get(params.id);
    if (!o) throw fail(404, 'Pedido no encontrado.');
    return { status: 200, body: o };
  });
  // Kitchen/delivery move an order forward. Unauthenticated on purpose in World 1; locking it down is a later lesson.
  r.post('/api/orders/:id/advance', ({ params }) => ({ status: 200, body: advance(params.id) }));
}

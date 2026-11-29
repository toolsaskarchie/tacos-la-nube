// Customers module: who orders. Kept separate so loyalty (World 3) can grow here without touching orders.
import { randomUUID } from 'node:crypto';
import { collection } from '../../lib/store.js';
import { fail } from '../../lib/http.js';

const customers = collection('customers');

export function findOrCreate({ name, phone }) {
  const n = String(name || '').trim().slice(0, 80);
  const p = String(phone || '').replace(/[^\d+]/g, '').slice(0, 20);
  if (!n || p.length < 8) throw fail(400, 'Necesitamos tu nombre y un teléfono válido.');
  return customers.all().find((c) => c.phone === p) ?? customers.add({ id: randomUUID(), name: n, phone: p, createdAt: new Date().toISOString() });
}

export function routes() {}

const $ = (s) => document.querySelector(s);
const money = (n) => `$${n}`;
const cart = new Map();
let menu = [];

import { ICONS } from '/img/icons.js';

// Only looks: an illustration per dish (public/img/<id>.svg), a color per category.
const ART = new Set(['pastor', 'suadero', 'campechanos', 'quesadilla', 'gringa', 'guacamole', 'nachos', 'enchiladas',
  'horchata', 'jamaica', 'margarita', 'michelada', 'cerveza']);
const CAT_ART = { Tacos: 'pastor', Antojitos: 'quesadilla', 'Aguas frescas': 'jamaica', Bebidas: 'jamaica', Bar: 'margarita' };
const artSrc = (m) => `/img/${ART.has(m.id) ? m.id : CAT_ART[m.category] || 'pastor'}.svg`;
const catClass = (c) => 'c-' + ({ Tacos: 'tacos', Antojitos: 'antojitos', 'Aguas frescas': 'bebidas', Bebidas: 'bebidas', Bar: 'bar' }[c] || 'otros');
const img = (src, cls) => { const i = document.createElement('img'); i.src = src; i.alt = ''; if (cls) i.className = cls; return i; };
const iconEl = (name) => { const sp = document.createElement('span'); sp.className = 'ico'; sp.innerHTML = ICONS[name] || ''; return sp; };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

async function api(path, opts) {
  const r = await fetch(path, { headers: { 'content-type': 'application/json' }, ...opts });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error || 'Error');
  return body;
}

function setQty(id, qty) {
  if (qty <= 0) cart.delete(id); else cart.set(id, Math.min(qty, 20));
  renderCart();
}

function renderCart() {
  const ul = $('#cart');
  ul.textContent = '';
  let total = 0, count = 0;
  for (const [id, qty] of cart) {
    const m = menu.find((x) => x.id === id);
    total += m.price * qty; count += qty;
    const li = el('li');
    const name = el('span', 'cname', m.name);
    const step = el('span', 'stepper');
    const minus = el('button', null, '−'); minus.type = 'button'; minus.setAttribute('aria-label', `Quitar un ${m.name}`);
    minus.onclick = () => setQty(id, qty - 1);
    const plus = el('button', null, '+'); plus.type = 'button'; plus.setAttribute('aria-label', `Agregar otro ${m.name}`);
    plus.onclick = () => setQty(id, qty + 1);
    step.append(minus, el('span', 'q', qty), plus);
    li.append(img(artSrc(m), 'cicon'), name, step, el('span', 'cprice', money(m.price * qty)));
    ul.append(li);
  }
  if (!cart.size) ul.innerHTML = '<li class="empty">Aún no agregas nada. Toca un platillo para empezar.</li>';
  $('#total').textContent = money(total);
  document.querySelectorAll('.dish').forEach((b) => {
    const q = cart.get(b.dataset.id) || 0;
    b.classList.toggle('in', q > 0);
    b.querySelector('.badge').textContent = q ? `${q}` : '';
  });
  $('#cartbar').hidden = !count;
  $('#cartbar-n').textContent = count;
  $('#cartbar-total').textContent = money(total);
}

async function showMenu() {
  menu = await api('/api/menu');
  const box = $('#menu'), cats = $('#cats');
  const groups = [...new Set(menu.map((m) => m.category))];
  for (const g of groups) {
    const a = el('a', catClass(g)); a.append(iconEl(g), document.createTextNode(g)); cats.append(a);
    const slug = g.toLowerCase().replace(/\s+/g, '-');
    a.href = `#cat-${slug}`;
    const h = el('h2', 'cat', g); h.id = `cat-${slug}`; box.append(h);
    const grid = el('div', 'grid');
    for (const m of menu.filter((x) => x.category === g)) {
      const b = el('button', 'dish ' + catClass(m.category)); b.type = 'button'; b.dataset.id = m.id;
      const art = el('span', 'art'); art.append(img(artSrc(m)));
      b.append(art, el('span', 'name', m.name), ...(m.description ? [el('span', 'desc', m.description)] : []), el('span', 'price', money(m.price)),
        el('span', 'add', '+'), el('span', 'badge'));
      b.setAttribute('aria-label', `Agregar ${m.name}, ${money(m.price)}`);
      b.onclick = () => setQty(m.id, (cart.get(m.id) || 0) + 1);
      grid.append(b);
    }
    box.append(grid);
  }
  renderCart();
}

// A small map from OpenStreetMap tiles, centered on the branch (plain images, no map library needed).
function drawMap(box) {
  const lat = Number(box.dataset.lat), lon = Number(box.dataset.lon), z = 16, T = 256;
  const n = 2 ** z, x = (lon + 180) / 360 * n;
  const r = lat * Math.PI / 180, y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
  const tx = Math.floor(x), ty = Math.floor(y);
  const layer = document.createElement('span'); layer.className = 'tiles-layer';
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
    const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy';
    im.src = `https://tile.openstreetmap.org/${z}/${tx + dx}/${ty + dy}.png`;
    im.style.left = `${(dx - (x - tx)) * T}px`; im.style.top = `${(dy - (y - ty)) * T}px`;
    layer.append(im);
  }
  box.prepend(layer);
}
const mapBox = document.querySelector('#map');
if (mapBox) drawMap(mapBox);

document.querySelectorAll('[data-icon]').forEach((e) => e.prepend(iconEl(e.dataset.icon)));

const PATH = {
  recoger: ['Confirmado', 'En preparación', 'Listo para recoger', 'Recogido'],
  entrega: ['Confirmado', 'En preparación', 'Recogido', 'En camino', 'Entregado'],
};
const NOW = {
  Confirmado: 'Recibimos tu pedido. La cocina ya lo tiene.',
  'En preparación': 'Tus tacos están en la plancha.',
  'Listo para recoger': '¡Listo! Pasa por él a la sucursal Centro.',
  Recogido: 'Gracias por tu visita. ¡Buen provecho!',
  'Recogido · entrega': 'El repartidor ya tiene tu pedido.',
  'En camino': 'Va en camino a tu casa.',
  Entregado: 'Entregado. ¡Buen provecho!',
};

async function track(id) {
  $('#shop').hidden = true; $('#hero').hidden = true; $('#track').hidden = false;
  $('#track-id').textContent = `#${id}`;
  const draw = async () => {
    const o = await api(`/api/orders/${encodeURIComponent(id)}`);
    const path = PATH[o.mode] || PATH.recoger;
    const at = Object.fromEntries(o.history.map((h) => [h.status, h.at]));
    const cur = path.indexOf(o.status);
    $('#track-now').textContent = (o.mode === 'entrega' && NOW[`${o.status} · entrega`]) || NOW[o.status] || o.status;
    const ol = $('#track-steps'); ol.textContent = '';
    path.forEach((s, i) => {
      const li = el('li', i < cur ? 'done' : i === cur ? 'current' : 'todo');
      li.append(el('span', 'dot'), el('span', 'label', o.mode === 'entrega' && s === 'Recogido' ? 'Lo recogió el repartidor' : s),
        el('span', 'time', at[s] ? new Date(at[s]).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) : ''));
      ol.append(li);
    });
    const lines = $('#track-lines'); lines.textContent = '';
    for (const l of o.lines) { const li = el('li'); li.append(el('span', null, `${l.qty} × ${l.name}`), el('span', null, money(l.qty * l.price))); lines.append(li); }
    const t = el('li', 'sum'); t.append(el('span', null, o.mode === 'entrega' ? 'Total · a domicilio' : 'Total · paso a recoger'), el('b', null, money(o.total))); lines.append(t);
  };
  await draw();
  setInterval(draw, 5000);
}

function whatsappText() {
  const lines = [...cart].map(([id, qty]) => { const m = menu.find((x) => x.id === id); return `${qty} × ${m.name} · ${money(m.price * qty)}`; });
  const total = [...cart].reduce((t, [id, qty]) => t + menu.find((x) => x.id === id).price * qty, 0);
  const f = new FormData($('#checkout'));
  const mode = f.get('mode') === 'entrega' ? 'A domicilio' : 'Paso a recoger';
  return ['¡Hola, Tacos La Nube! Quiero pedir:', ...lines, `Total: ${money(total)}`, mode, f.get('name') ? `A nombre de: ${f.get('name')}` : ''].filter(Boolean).join('\n');
}
$('#whatsapp').onclick = (e) => {
  if (!cart.size) { e.preventDefault(); $('#msg').textContent = 'Agrega al menos un platillo.'; return; }
  e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(whatsappText())}`;
};

$('#checkout').onsubmit = async (e) => {
  e.preventDefault();
  if (!cart.size) { $('#msg').textContent = 'Agrega al menos un platillo.'; return; }
  const f = new FormData(e.target);
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Enviando…';
  try {
    const o = await api('/api/orders', { method: 'POST', body: JSON.stringify({
      customer: { name: f.get('name'), phone: f.get('phone') }, mode: f.get('mode'), branch: 'Centro',
      items: [...cart].map(([id, qty]) => ({ id, qty })) }) });
    location.search = `?pedido=${o.id}`;
  } catch (err) { $('#msg').textContent = err.message; btn.disabled = false; btn.textContent = 'Confirmar pedido'; }
};

const id = new URLSearchParams(location.search).get('pedido');
if (id) track(id); else showMenu();

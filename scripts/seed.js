// Loads the taquería menu. Safe to run any number of times: it only adds what's missing.
import { collection } from '../src/lib/store.js';
import { SEED } from '../src/modules/menu/index.js';

const menu = collection('menu', SEED);
let added = 0;
for (const item of SEED) {
  if (!menu.get(item.id)) {
    menu.add(item);
    added++;
  }
}
console.log(JSON.stringify({ msg: 'Menú listo', items: menu.all().length, added }));

// Tiny JSON-file store. In World 2 this module is the only thing that changes when the data moves to RDS.
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const DIR = process.env.DATA_DIR || join(process.cwd(), 'data');
mkdirSync(DIR, { recursive: true });

export function collection(name, seed = []) {
  const file = join(DIR, `${name}.json`);
  let items = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : structuredClone(seed);
  const save = () => {
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(items, null, 2));
    renameSync(tmp, file); // atomic replace: a crash never leaves half a file
  };
  if (!existsSync(file)) save();
  return {
    all: () => items,
    get: (id) => items.find((x) => x.id === id),
    add: (item) => { items.push(item); save(); return item; },
    update: (id, patch) => {
      const i = items.findIndex((x) => x.id === id);
      if (i < 0) return null;
      items[i] = { ...items[i], ...patch };
      save();
      return items[i];
    },
  };
}

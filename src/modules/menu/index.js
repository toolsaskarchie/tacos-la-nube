// Menu module: what the taquería sells. Owns its own data; other modules ask through getItem().
import { collection } from '../../lib/store.js';

export const SEED = [
  { id: 'pastor', name: 'Tacos al pastor', price: 75, category: 'Tacos', description: 'Con piña, cebolla y cilantro. Orden de 3.' },
  { id: 'suadero', name: 'Tacos de suadero', price: 75, category: 'Tacos', description: 'Suaves, en su jugo. Orden de 3.' },
  { id: 'campechanos', name: 'Tacos campechanos', price: 80, category: 'Tacos', description: 'Suadero con longaniza. Orden de 3.' },
  { id: 'quesadilla', name: 'Quesadilla de queso', price: 60, category: 'Antojitos', description: 'Tortilla de maíz con queso Oaxaca.' },
  { id: 'gringa', name: 'Gringa', price: 90, category: 'Antojitos', description: 'Tortilla de harina, pastor y queso.' },
  { id: 'guacamole', name: 'Guacamole con totopos', price: 95, category: 'Antojitos', description: 'Hecho al momento, para compartir.' },
  { id: 'nachos', name: 'Nachos con queso', price: 120, category: 'Antojitos', description: 'Totopos, queso, frijoles y jalapeños.' },
  { id: 'enchiladas', name: 'Enchiladas verdes', price: 130, category: 'Antojitos', description: 'Rellenas de pollo, con crema y queso.' },
  { id: 'horchata', name: 'Agua de horchata', price: 35, category: 'Aguas frescas', description: 'De arroz con canela. Medio litro.' },
  { id: 'jamaica', name: 'Agua de jamaica', price: 35, category: 'Aguas frescas', description: 'De flor de jamaica. Medio litro.' },
  { id: 'margarita', name: 'Margarita de limón', price: 120, category: 'Bar', description: 'Tequila, limón y sal en el borde.' },
  { id: 'michelada', name: 'Michelada', price: 95, category: 'Bar', description: 'Cerveza, limón, salsas y chile.' },
  { id: 'cerveza', name: 'Cerveza artesanal', price: 70, category: 'Bar', description: 'Mexicana, bien fría.' },
];

const items = collection('menu', SEED);
export const getItem = (id) => items.get(id);

export function routes(r) {
  r.get('/api/menu', () => ({ status: 200, body: items.all() }));
}

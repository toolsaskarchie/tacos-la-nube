// Small line icons (our own, static) used next to labels.
const s = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  Tacos: s('<path d="M3 15a9 9 0 0 1 18 0z"/><path d="M7 12c1-1 2-1 3 0s2 1 3 0 2-1 3 0"/>'),
  Antojitos: s('<path d="M3 17a9 7 0 0 1 18 0z"/><path d="M8 17l3-6M13 17l3-6"/>'),
  Bebidas: s('<path d="M6 6h12l-1.5 15h-9z"/><path d="M14 6l2-4"/><path d="M7 11h10"/>'),
  'Aguas frescas': s('<path d="M7 4h10l-1.5 17h-7z"/><path d="M7.5 9h9"/><circle cx="12" cy="14" r="1.5"/>'),
  Bar: s('<path d="M4 4h16l-8 9z"/><path d="M12 13v7M8 20h8"/><path d="M15 4l3-2"/>'),
  whatsapp: s('<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c.5 2.5 2.5 4.5 5 5l1.2-1.2-2-1-.8.6a4 4 0 0 1-1.8-1.8l.6-.8-1-2z"/>'),
  recoger: s('<path d="M5 8h14l-1 13H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>'),
  entrega: s('<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l-2-7h-3"/><path d="M15 10h3l2 4"/>'),
  pin: s('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  reloj: s('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
};

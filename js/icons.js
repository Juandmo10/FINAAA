/**
 * icons.js — Ilustraciones SVG minimalistas para Fina
 */

const SVG_ATTRS = 'xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';

/** Paths por id de icono (trazo único o compuesto) */
const PATHS = {
  // Categorías egreso
  alimentacion: '<path d="M4 14h16M6 14V8a2 2 0 012-2h1l2-3h2l2 3h1a2 2 0 012 2v6"/><circle cx="12" cy="17" r="2"/>',
  transporte: '<path d="M5 17h14l-1-5H6l-1 5zM6 12l1-4h10l1 4"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
  entretenimiento: '<rect x="4" y="8" width="16" height="10" rx="2"/><path d="M9 12v4M12 10v6M15 13v3"/><circle cx="8" cy="6" r="1.5"/><circle cx="16" cy="6" r="1.5"/>',
  salud: '<path d="M12 5v14M5 12h14"/><rect x="6" y="6" width="12" height="12" rx="3" opacity="0.35" stroke="currentColor" fill="none"/>',
  servicios: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  ropa: '<path d="M8 4l-2 3h12l-2-3M6 7v13h12V7"/><path d="M9 7V5a3 3 0 016 0v2"/>',
  vivienda: '<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/><rect x="10" y="14" width="4" height="5" rx="0.5"/>',
  educacion: '<path d="M4 8l8-4 8 4-8 4-8-4z"/><path d="M6 10v5c0 2 3 3 6 3s6-1 6-3v-5"/>',
  bienestar: '<path d="M12 3c-2 3-6 4-6 8a6 6 0 1012 0c0-4-4-5-6-8z"/>',
  deudas: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h4"/>',
  regalos: '<rect x="4" y="11" width="16" height="9" rx="1"/><path d="M12 11V7M8 7h8a2 2 0 100-4H8a2 2 0 100 4zM12 11H8m4 0h4"/>',
  otros: '<path d="M4 7h16v12H4z"/><path d="M8 7V5a2 2 0 014 0v2"/>',

  // Categorías ingreso
  salario: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 7V5a4 4 0 018 0v2"/><path d="M3 12h18"/>',
  freelance: '<rect x="4" y="6" width="16" height="11" rx="2"/><path d="M8 17h8"/>',
  inversiones: '<path d="M4 18l5-6 4 3 7-9"/><path d="M16 6h4v4"/>',
  bono: '<rect x="4" y="11" width="16" height="9" rx="1"/><path d="M12 11V7M9 7h6a1.5 1.5 0 100-3H9a1.5 1.5 0 100 3z"/>',
  otros_ingreso: '<path d="M4 10h16v9H4z"/><path d="M8 10V7a4 4 0 018 0v3"/><circle cx="12" cy="15" r="1.5"/>',

  // Objetivos / picker
  emergency: '<path d="M12 4l8 14H4L12 4z"/><path d="M12 10v3M12 16h.01"/>',
  travel: '<path d="M4 14l8-8 8 8H4z"/><circle cx="12" cy="16" r="1"/>',
  car: '<path d="M5 17h14l-1-5H6l-1 5zM7 17.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm10 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>',
  house: '<path d="M4 11l8-7 8 7v8H4v-8z"/>',
  book: '<path d="M5 5h6a2 2 0 012 2v12H7a2 2 0 00-2 2V5z"/><path d="M19 5h-6a2 2 0 00-2 2v12h6a2 2 0 002-2V5z"/>',
  laptop: '<rect x="3" y="6" width="18" height="11" rx="2"/><path d="M2 19h20"/>',
  retire: '<circle cx="12" cy="8" r="3"/><path d="M6 20v-1a6 6 0 0112 0v1"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  wallet: '<rect x="3" y="7" width="18" height="11" rx="2"/><circle cx="16" cy="12" r="1.5" fill="currentColor"/>',
  beach: '<circle cx="12" cy="12" r="4"/><path d="M4 18c2-3 5-4 8-4s6 1 8 4"/><path d="M2 20h20"/>',
  ring: '<circle cx="12" cy="14" r="5"/><path d="M9 9l3-5 3 5"/>',
  graduation: '<path d="M3 10l9-5 9 5-9 5-9-5z"/><path d="M6 12v4c0 2 3 3 6 3s6-1 6-3v-4"/>',
  sofa: '<path d="M4 14h16v4H4z"/><path d="M6 14V10a2 2 0 012-2h8a2 2 0 012 2v4"/>',
  dumbbell: '<path d="M4 10v4M20 10v4M7 12h10"/><rect x="2" y="9" width="3" height="6" rx="1"/><rect x="19" y="9" width="3" height="6" rx="1"/>',
  guitar: '<ellipse cx="12" cy="16" rx="6" ry="4"/><path d="M12 16V6l3-2"/><circle cx="14" cy="5" r="1" fill="currentColor"/>',
  smartphone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17h2"/>',
  dog: '<circle cx="9" cy="10" r="2"/><circle cx="15" cy="10" r="2"/><path d="M6 14c1 2 3 3 6 3s5-1 6-3"/><path d="M7 8l-2-2M17 8l2-2"/>',
  baby: '<circle cx="12" cy="9" r="3"/><path d="M8 20v-1a4 4 0 018 0v1"/>',
  tree: '<path d="M12 4c-3 4-6 5-6 9a6 6 0 1012 0c0-4-3-5-6-9z"/><path d="M10 20h4"/>',
  zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  tool: '<path d="M15 5l4 4-6 6-4-4 6-6z"/><path d="M5 19l3-3"/>',
  palette: '<circle cx="12" cy="12" r="8"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/><circle cx="12" cy="15" r="1" fill="currentColor"/>',
  hospital: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M12 8v8M8 12h8"/>',
  pizza: '<path d="M12 4l8 14H4L12 4z"/><circle cx="10" cy="12" r="1" fill="currentColor"/><circle cx="14" cy="14" r="1" fill="currentColor"/>',
  star: '<path d="M12 3l2.4 6.8H22l-5.6 4.2 2.2 6.8L12 16.8l-6.6 3.8 2.2-6.8L2 9.8h7.6L12 3z"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  diamond: '<path d="M12 3l7 7-7 11-7-11 7-11z"/>',
  tent: '<path d="M12 4l9 14H3L12 4z"/><path d="M12 18v-6"/>',
  rocket: '<path d="M12 3c3 4 4 8 4 12a4 4 0 01-8 0c0-4 1-8 4-12z"/><path d="M9 14l-2 5 5-2M15 14l2 5-5-2"/><circle cx="12" cy="11" r="2"/>',
  unicorn: '<path d="M8 16c0-3 2-6 4-8 2 2 4 5 4 8"/><path d="M6 18h12"/><path d="M16 8l2-3 1 2"/>',

  // UI / métricas / estados
  income: '<path d="M12 3v18"/><path d="M5 10l7-7 7 7"/><circle cx="12" cy="18" r="1" fill="currentColor"/>',
  expense: '<path d="M12 21V3"/><path d="M5 14l7 7 7-7"/>',
  savings: '<path d="M12 3c-4 0-7 2-7 6 0 5 7 10 7 12 0-2 7-7 7-12 0-4-3-6-7-6z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  'cloud-sun': '<path d="M8 17h9a4 4 0 000-8 5 5 0 00-9.8 1.5"/><circle cx="17" cy="7" r="2"/>',
  moon: '<path d="M20 14a7 7 0 11-8-10 9 9 0 108 10z"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  chart: '<path d="M4 19V5M10 19V9M16 19v-6M22 19V3"/>',
  'calendar-check': '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M9 14l2 2 4-4"/>',
  lightbulb: '<path d="M9 18h6M10 22h4"/><path d="M12 3a6 6 0 00-3 11v2h6v-2a6 6 0 00-3-11z"/>',
  alert: '<path d="M12 4l8 14H4L12 4z"/><path d="M12 10v3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  check: '<path d="M5 12l4 4 10-10"/>',
  'status-on': '<circle cx="12" cy="12" r="8" fill="currentColor" opacity="0.25"/><circle cx="12" cy="12" r="4" fill="currentColor"/>',
  'status-warn': '<path d="M12 4l8 14H4L12 4z"/>',
  'status-behind': '<circle cx="12" cy="12" r="8"/><path d="M8 8l8 8M16 8l-8 8"/>',
  'status-done': '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 6-6"/>',
  wave: '<path d="M4 12h2M8 12h2M12 12h2M16 12h2M20 12h2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>',
  edit: '<path d="M12 20h8M16 4l4 4-10 10H6v-4L16 4z"/>',
  trash: '<path d="M4 7h16M9 7V5h6v2M7 7l1 12h8l1-12"/>',
  contribute: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>',
};

/** Iconos disponibles para objetivos */
export const GOAL_ICON_IDS = [
  'emergency', 'travel', 'car', 'house', 'book', 'laptop', 'retire', 'target',
  'wallet', 'beach', 'ring', 'graduation', 'sofa', 'dumbbell', 'guitar', 'smartphone',
  'dog', 'baby', 'tree', 'zap', 'tool', 'palette', 'hospital', 'pizza', 'star',
  'sparkle', 'diamond', 'tent', 'rocket', 'unicorn',
];

/** Migración emoji → icon id */
export const EMOJI_TO_ICON = {
  '🆘': 'emergency', '✈️': 'travel', '🚗': 'car', '🏠': 'house', '📚': 'book',
  '💻': 'laptop', '👴': 'retire', '🎯': 'target', '💰': 'wallet', '🏖️': 'beach',
  '💍': 'ring', '🎓': 'graduation', '🛋️': 'sofa', '🏋️': 'dumbbell', '🎸': 'guitar',
  '📱': 'smartphone', '🐶': 'dog', '👶': 'baby', '🌴': 'tree', '⚡': 'zap',
  '🔧': 'tool', '🎨': 'palette', '🏥': 'hospital', '🍕': 'pizza', '⭐': 'star',
  '🌟': 'sparkle', '💎': 'diamond', '🎪': 'tent', '🚀': 'rocket', '🦄': 'unicorn',
  '🍽️': 'alimentacion', '🎮': 'entretenimiento', '💊': 'salud', '💡': 'servicios',
  '👕': 'ropa', '💆': 'bienestar', '💳': 'deudas', '🎁': 'regalos', '📦': 'otros',
  '💼': 'salario', '📈': 'inversiones', '🏦': 'otros_ingreso',
};

/**
 * SVG inline como string
 */
export function iconSvg(id, { size = 24, color = 'currentColor', className = '' } = {}) {
  const paths = PATHS[id] || PATHS.target;
  const cls = className ? ` class="${className}"` : '';
  return `<svg ${SVG_ATTRS}${cls} width="${size}" height="${size}" style="color:${color}" aria-hidden="true">${paths}</svg>`;
}

/**
 * HTML envuelto en span.fina-icon
 */
export function iconHtml(id, opts = {}) {
  const size = opts.size || 24;
  const extra = opts.className ? ` fina-icon--${opts.className}` : '';
  const lg = size >= 32 ? ' fina-icon--lg' : size <= 18 ? ' fina-icon--sm' : '';
  return `<span class="fina-icon${extra}${lg}" role="img" aria-hidden="true">${iconSvg(id, opts)}</span>`;
}

/** Insertar icono en elemento */
export function mountIcon(el, id, opts = {}) {
  if (!el) return;
  el.innerHTML = iconSvg(id, opts);
  el.classList.add('fina-icon-wrap');
}

/** Resolver icon id desde categoría u objetivo legacy */
export function resolveIconId(source) {
  if (!source) return 'target';
  if (PATHS[source]) return source;
  if (EMOJI_TO_ICON[source]) return EMOJI_TO_ICON[source];
  return 'target';
}

/** Icono de categoría (id de categoría = id de icono) */
export function categoryIconHtml(categoryId, color) {
  return iconHtml(resolveIconId(categoryId), { size: 22, color });
}

/** Estado de objetivo → icono */
export function statusIconId(statusKey) {
  const map = {
    completed: 'status-done',
    behind: 'status-behind',
    on_track: 'status-on',
    at_risk: 'status-warn',
  };
  return map[statusKey] || 'status-on';
}

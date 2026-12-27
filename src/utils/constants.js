const env = import.meta.env || {};

export const CATEGORIES = {
  anillos: 'Anillos',
  aros: 'Aros y abridores',
  argollas: 'Argollas',
  collares: 'Collares y dijes',
  pulseras: 'Pulseras',
  charms: 'Línea Pandora',
  otros: 'Otros',
};
export const CATEGORY_ORDER = Object.keys(CATEGORIES);

export const CARD_FACTOR = 1.15;

export const LOCAL = {
  direccion: 'Miguel Hernández 14',
  ciudad: 'San Fernando del Valle de Catamarca',
  mapa: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Miguel Hernández 14, San Fernando del Valle de Catamarca, Argentina')}`,
};
export const CUENTA = { alias: 'EUNOIA2027', titular: 'Kiara del Pino' };
export const ENTREGAS = { retiro: 'Retiro en el local', uber: 'Uber envíos' };

export const WHATSAPP = env.VITE_WHATSAPP || '5493834906648';
export const INSTAGRAM = env.VITE_INSTAGRAM || 'eunoia__cta';
export const ADMIN_EMAILS = (env.VITE_ADMIN_EMAILS || 'kiara@eunoia.com,matias@eunoia.com')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const CHECKOUT_METHODS = {
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta (+15%)',
};
export const PAY_METHODS = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta +15%',
};
export const MOVE_CATS = {
  reinversion: 'Reinversión',
  pareja: 'Gastos de pareja',
  retiro_kiara: 'Retiro Kiara',
  retiro_matias: 'Retiro Matías',
  otro: 'Otro ingreso',
};

import { ENTREGAS, MOVE_CATS, PAY_METHODS } from './constants.js';
import { money0 } from './format.js';
import { enlaceWhatsapp } from './whatsapp.js';

export const GRUPOS = [
  ['La tienda', { pedido: ['Pedidos nuevos', 'Cuando alguien hace un pedido en la página'] }],
  [
    'Ventas',
    {
      confirmado: ['Pedidos confirmados', 'Cuando se confirma un pedido y se descuenta el stock'],
      cancelado: ['Pedidos cancelados', 'Cuando se cancela un pedido'],
      venta: ['Ventas fuera de la web', 'Las que se cargan a mano desde Stock'],
      cobro: ['Cobros', 'Cada pago que se registra en una venta'],
      edicion: ['Ventas editadas', 'Cuando se corrige o se elimina una venta'],
    },
  ],
  [
    'Stock',
    {
      agotado: ['Joyas agotadas', 'Cuando una joya se queda sin stock'],
      ultima: ['Última unidad', 'Cuando queda una sola'],
      joya: ['Cambios en las joyas', 'Joyas nuevas, editadas o eliminadas, fotos, lotes y cantidades'],
    },
  ],
  [
    'Caja y banners',
    {
      caja: ['Movimientos de caja', 'Ingresos, egresos y ajustes de saldo'],
      banner: ['Cambios en los banners', 'Cuando se agrega, edita, ordena o elimina un banner'],
    },
  ],
];

export const TIPOS = GRUPOS.flatMap(([, tipos]) => Object.keys(tipos));
export const DE_STOCK = ['agotado', 'ultima'];

const RUTAS = { agotado: '/socios/stock', ultima: '/socios/stock', joya: '/socios/stock', caja: '/socios/caja', banner: '/socios/banners' };
export const rutaDe = (tipo) => RUTAS[tipo] || '/socios';

const nombreDe = (o) => o.customer?.name || 'Sin nombre';
const joyasDe = (o) => (o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ');
const numeroDe = (o) => `#${o.number || o.id}`;
const cobrado = (o) => (o.pays || []).reduce((s, p) => s + (p.amount || 0), 0);

const LARGO_JOYAS = 160;

export function escribirle(o) {
  if (!o.customer?.phone) return null;
  const joyas = joyasDe(o);
  const cuales = joyas.length <= LARGO_JOYAS ? ` (${joyas})` : '';
  return enlaceWhatsapp(`Hola ${nombreDe(o).split(' ')[0]}! Te escribimos de eunoia por tu pedido ${numeroDe(o)}${cuales}.`, o.customer.phone);
}

export const avisoDePedido = (o) => ({
  id: `pedido-${o.id}`,
  tipo: 'pedido',
  titulo: `Pedido nuevo de ${nombreDe(o)}`,
  detalle: [joyasDe(o), money0(o.total), ENTREGAS[o.customer?.delivery]].filter(Boolean).join(' · '),
  whatsapp: escribirle(o),
  en: o.createdAt,
});

const deVenta = (o) => `${nombreDe(o)} · ${money0(o.total)}`;

export const confirmado = (o) => ({ tipo: 'confirmado', titulo: `Pedido ${numeroDe(o)} confirmado`, detalle: deVenta(o) });
export const cancelado = (o) => ({ tipo: 'cancelado', titulo: `Pedido ${numeroDe(o)} cancelado`, detalle: deVenta(o) });
export const ventaManual = (o) => ({ tipo: 'venta', titulo: `Venta de ${money0(o.total)}`, detalle: `${joyasDe(o)} · ${nombreDe(o)}` });
export const ventaEditada = (o) => ({ tipo: 'edicion', titulo: `Venta ${numeroDe(o)} editada`, detalle: deVenta(o) });
export const ventaEliminada = (o) => ({ tipo: 'edicion', titulo: `Venta ${numeroDe(o)} eliminada`, detalle: deVenta(o) });
export const medioAsignado = (n, medio) => ({
  tipo: 'edicion',
  titulo: 'Medio de pago asignado',
  detalle: `${PAY_METHODS[medio]} en ${n === 1 ? 'una venta' : `${n} ventas`}`,
});

export function cobro(o, pago) {
  const debe = o.total - cobrado(o) - pago.amount;
  return {
    tipo: 'cobro',
    titulo: `Cobro de ${money0(pago.amount)}`,
    detalle: `${nombreDe(o)}, venta ${numeroDe(o)} · ${debe > 0 ? `debe ${money0(debe)}` : 'pagado'}`,
  };
}

export const joya = (titulo, nombre) => ({ tipo: 'joya', titulo, detalle: nombre });

export function deStock(cambios) {
  return cambios.flatMap(({ nombre, antes, ahora }) => {
    if (ahora <= 0 && antes > 0) return { tipo: 'agotado', titulo: `Se agotó ${nombre}`, detalle: 'Ya no se puede comprar en la página.' };
    if (ahora === 1 && antes > 1) return { tipo: 'ultima', titulo: `Queda una sola unidad de ${nombre}`, detalle: 'Es la última en stock.' };
    return [];
  });
}

export const movimiento = (titulo, m) => ({
  tipo: 'caja',
  titulo: `${titulo} de ${money0(m.amount)}`,
  detalle: [MOVE_CATS[m.category], m.method === 'cuenta' ? 'Cuenta' : 'Efectivo', m.note].filter(Boolean).join(' · '),
});

export const banner = (titulo, detalle = '') => ({ tipo: 'banner', titulo, detalle });

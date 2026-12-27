import { CHECKOUT_METHODS, CUENTA, ENTREGAS, LOCAL } from './constants';
import { money } from './format';
import { normalizarTelefono } from './whatsapp';

export function validar(form) {
  const errores = {};
  if (form.en === 'uber' && form.di.trim().length < 5) errores.di = 'Escribí la calle y el número.';
  if (form.nm.trim().length < 2) errores.nm = 'Escribí tu nombre y apellido.';
  if (!normalizarTelefono(form.te)) errores.te = 'Escribilo con la característica, por ejemplo 383 4123456.';
  return errores;
}

export function newOrderNumber() {
  return 'W' + Date.now().toString(36).toUpperCase().slice(-5);
}

export function datosCliente(form) {
  const cliente = { name: form.nm.trim(), phone: normalizarTelefono(form.te), delivery: form.en };
  if (form.en === 'uber') {
    cliente.address = form.di.trim();
    if (form.re.trim()) cliente.reference = form.re.trim();
  }
  return cliente;
}

export function describirEntrega(c = {}) {
  if (c.delivery === 'retiro') return ENTREGAS.retiro;
  if (c.delivery === 'uber') return `${ENTREGAS.uber} a ${c.address}${c.reference ? ` (${c.reference})` : ''}`;
  if (c.address) return `Envío a ${[c.address, c.city, c.province].filter(Boolean).join(', ')}${c.cp ? ` (CP ${c.cp})` : ''}`;
  return '';
}

export function buildMessage({ number, lines, form, total }) {
  const items = lines.map((l) => `• ${l.qty} x ${l.name}: ${money(l.price * l.qty)}`);
  const entrega = form.en === 'retiro' ? `${ENTREGAS.retiro} (${LOCAL.direccion})` : describirEntrega(datosCliente(form));
  const pago = form.pm === 'transferencia' ? `Transferencia al alias ${CUENTA.alias}` : CHECKOUT_METHODS[form.pm];
  return [
    `Hola eunoia! Hice el pedido #${number} en la página:`,
    ...items,
    '',
    `Total: ${money(total)}`,
    `Pago: ${pago}`,
    `Entrega: ${entrega}`,
    `Nombre: ${form.nm.trim()}`,
    '',
    form.pm === 'transferencia' ? 'Les mando el comprobante por acá.' : 'Quiero pagar con tarjeta, ¿cómo seguimos?',
  ].join('\n');
}

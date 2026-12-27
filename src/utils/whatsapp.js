import { WHATSAPP } from './constants.js';

const CARACTERISTICA_LOCAL = '383';

export const enlaceWhatsapp = (texto, numero = WHATSAPP) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

export function normalizarTelefono(valor) {
  const crudo = String(valor || '').trim();
  let d = crudo.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (crudo.startsWith('+') && !d.startsWith('54')) return d.length >= 8 && d.length <= 15 ? d : null;
  if (d.startsWith('54') && d.length >= 12) d = d.slice(2);
  if (d.startsWith('9') && d.length === 11) d = d.slice(1);
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length === 12) {
    const corte = (d.startsWith('11') ? [2] : [3, 4]).find((n) => d.slice(n, n + 2) === '15');
    if (corte) d = d.slice(0, corte) + d.slice(corte + 2);
  }
  if (d.length === 9 && d.startsWith('15')) d = d.slice(2);
  if (d.length === 7) d = CARACTERISTICA_LOCAL + d;
  return /^[1-9]\d{9}$/.test(d) ? `549${d}` : null;
}

export function mostrarTelefono(numero) {
  const m = /^549(\d{3})(\d{3})(\d{4})$/.exec(numero || '');
  return m ? `${m[1]} ${m[2]}-${m[3]}` : numero ? `+${numero}` : '';
}

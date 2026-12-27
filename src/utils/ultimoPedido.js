const KEY = 'eunoia-ultimo-pedido';
const VIGENCIA_MS = 7 * 24 * 60 * 60 * 1000;

export function guardarPedido(pedido) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...pedido, at: Date.now() }));
  } catch {}
}

export function leerPedido() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    return p && p.number && p.url && Date.now() - p.at < VIGENCIA_MS ? p : null;
  } catch {
    return null;
  }
}

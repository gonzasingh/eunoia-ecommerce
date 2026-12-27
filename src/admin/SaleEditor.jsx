import { useRef, useState } from 'react';
import { Plus, Trash } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { CARD_FACTOR, PAY_METHODS } from '../utils/constants';
import { formatDate, fromInputDate, money0, toInputDate } from '../utils/format';
import { describirEntrega } from '../utils/checkout';
import { stockChanges } from '../utils/stock';
import { mostrarTelefono } from '../utils/whatsapp';
import { deleteOrder, updateOrder } from '../services/orders';
import { computeCash, orderStatus } from './money';
import Dialog, { useDialog } from './Dialog';
import { Campo, Efecto, Opts, Tag, useAction } from './ui';

const ESTADOS = {
  pendiente: 'Pendiente (stock sin descontar)',
  confirmado: 'Confirmada (stock descontado)',
  cancelado: 'Cancelada',
};

const round2 = (n) => Math.round(n * 100) / 100;

function unidades(n) {
  return `${n} ${n === 1 ? 'unidad' : 'unidades'}`;
}

function SaleForm({ order, orders, movements, cash, products }) {
  const { user } = useAuth();
  const { close } = useDialog();
  const { busy, err, run } = useAction();
  const [confirmando, setConfirmando] = useState(false);
  const nextKey = useRef(0);
  const [f, setF] = useState(() => ({
    name: order.customer?.name || '',
    date: toInputDate(order.createdAt),
    status: order.status,
    items: (order.items || []).map((i) => ({ ...i })),
    pays: (order.pays || []).map((p) => ({ ...p, key: nextKey.current++ })),
  }));

  const entrega = describirEntrega(order.customer);
  const nombreDe = (id, fallback) => products.find((p) => p.id === id)?.name || fallback;
  const setItem = (idx, k) => (e) =>
    setF((s) => ({ ...s, items: s.items.map((i, n) => (n === idx ? { ...i, [k]: e.target.value } : i)) }));
  const setPay = (key, k) => (e) =>
    setF((s) => ({ ...s, pays: s.pays.map((p) => (p.key === key ? { ...p, [k]: e.target.value } : p)) }));

  const items = f.items.map((i) => ({
    ...i,
    qty: Math.max(1, Math.floor(Number(i.qty) || 1)),
    price: Math.max(0, Number(i.price) || 0),
  }));
  const total = items.reduce((s, i) => s + i.qty * i.price, 0) + (Number(order.shipping) || 0);
  const pays = f.pays.map((p) => ({ ...p, amount: Number(p.amount) || 0 })).filter((p) => p.amount > 0);
  const paid = pays.reduce((s, p) => s + p.amount, 0);
  const debt = round2(total - paid);
  const excedido = debt < 0;
  const borrador = { ...order, status: f.status, items, total, pays };

  const antes = computeCash({ orders, movements, start: cash.start }).x;
  const despues = computeCash({ orders: orders.map((o) => (o.id === order.id ? borrador : o)), movements, start: cash.start }).x;
  const sinOrden = computeCash({ orders: orders.filter((o) => o.id !== order.id), movements, start: cash.start }).x;

  const stock = Object.entries(stockChanges(order, borrador));
  const vuelven = Object.entries(stockChanges(order, { ...order, status: 'cancelado' }));

  const addPay = () =>
    setF((s) => ({
      ...s,
      pays: [...s.pays, { key: nextKey.current++, amount: debt > 0 ? String(debt) : '', method: 'efectivo' }],
    }));
  const removePay = (key) => setF((s) => ({ ...s, pays: s.pays.filter((p) => p.key !== key) }));

  async function save(e) {
    e.preventDefault();
    if (excedido) return;
    const createdAt = f.date === toInputDate(order.createdAt) ? order.createdAt : fromInputDate(f.date);
    const ok = await run(() =>
      updateOrder(order.id, {
        customerName: f.name.trim(),
        createdAt,
        status: f.status,
        items,
        pays: pays.map(({ key, ...p }) => ({ ...p, by: p.by || user.email, at: p.at || Date.now() })),
      })
    );
    if (ok) close();
  }

  async function remove() {
    if (await run(() => deleteOrder(order.id))) close();
  }

  return (
    <form className="formulario" onSubmit={save}>
      <p className="dialogo__sub">
        #{order.number || order.id} · {formatDate(order.createdAt)}
        {order.source === 'web' ? ' · pedido web' : order.source === 'manual' ? ' · fuera de la web' : order.source === 'excel' ? ' · importada del Excel' : ''}
      </p>

      <fieldset className="grupo">
        <legend className="grupo__titulo">Datos</legend>
        <div className="campos campos--2">
          <Campo label="Cliente">
            <input value={f.name} onChange={(e) => setF((s) => ({ ...s, name: e.target.value }))} />
          </Campo>
          <Campo label="Fecha de la venta">
            <input type="date" required value={f.date} onChange={(e) => setF((s) => ({ ...s, date: e.target.value }))} />
          </Campo>
          {order.source === 'web' && (
            <Campo label="Estado del pedido" className="campo--ancho">
              <select value={f.status} onChange={(e) => setF((s) => ({ ...s, status: e.target.value }))}>
                <Opts o={ESTADOS} />
              </select>
            </Campo>
          )}
        </div>
        {(entrega || order.customer?.phone) && (
          <p className="grupo__nota">{[entrega, mostrarTelefono(order.customer?.phone)].filter(Boolean).join(' · ')}</p>
        )}
      </fieldset>

      <fieldset className="grupo">
        <legend className="grupo__titulo">Joyas</legend>
        <ul className="lineas">
          {f.items.map((i, idx) => (
            <li className="linea" key={`${i.productId || i.name}-${idx}`}>
              <span className="linea__nombre">{nombreDe(i.productId, i.name)}</span>
              <Campo label="Cantidad">
                <input type="number" min="1" step="1" required value={i.qty} onChange={setItem(idx, 'qty')} />
              </Campo>
              <Campo label="Precio unitario">
                <input type="number" min="0" required value={i.price} onChange={setItem(idx, 'price')} />
              </Campo>
            </li>
          ))}
        </ul>
        {Number(order.shipping) > 0 && <p className="grupo__nota">Incluye envío de {money0(order.shipping)}.</p>}
      </fieldset>

      <fieldset className="grupo">
        <legend className="grupo__titulo">Cobros</legend>
        {f.pays.length === 0 && <p className="grupo__nota">Todavía no hay cobros registrados.</p>}
        <ul className="lineas">
          {f.pays.map((p, idx) => (
            <li className="cobro" key={p.key}>
              <Campo label={`Monto del cobro ${idx + 1}`}>
                <input type="number" min="0" value={p.amount} onChange={setPay(p.key, 'amount')} />
              </Campo>
              <Campo label="Medio">
                <select value={p.method} onChange={setPay(p.key, 'method')}>
                  {p.method === 'sin_asignar' && <option value="sin_asignar">Sin asignar</option>}
                  <Opts o={PAY_METHODS} />
                </select>
              </Campo>
              <button type="button" className="icono-boton" onClick={() => removePay(p.key)} aria-label={`Quitar el cobro ${idx + 1}`}>
                <Trash aria-hidden="true" />
              </button>
              {p.method === 'tarjeta' && Number(p.amount) > 0 && (
                <p className="cobro__nota">Entra a la cuenta {money0(Number(p.amount) * CARD_FACTOR)} (con el 15% de tarjeta).</p>
              )}
            </li>
          ))}
        </ul>
        <button type="button" className="btn o btn--chico" onClick={addPay}>
          <Plus aria-hidden="true" />
          Agregar cobro
        </button>
      </fieldset>

      <div className="balance">
        <div>
          <span className="balance__rotulo">Total</span>
          <b>{money0(total)}</b>
        </div>
        <div>
          <span className="balance__rotulo">Cobrado</span>
          <b>{money0(paid)}</b>
        </div>
        <div>
          <span className="balance__rotulo">{excedido ? 'Cobrado de más' : 'Debe'}</span>
          <b>{money0(Math.abs(debt))}</b>
        </div>
        {f.status === 'cancelado' ? <Tag c="ago">Cancelado</Tag> : <Tag c={orderStatus({ total, pays })} />}
      </div>

      {excedido && (
        <p className="error" role="alert">
          Los cobros suman {money0(paid)} y la venta vale {money0(total)}. Corregí un monto antes de guardar.
        </p>
      )}

      {stock.length > 0 && (
        <div className="efecto">
          <p className="efecto__titulo">Stock</p>
          <ul className="efecto__lista">
            {stock.map(([id, d]) => (
              <li key={id}>
                <span>{nombreDe(id, 'Joya')}</span>
                <b>{d > 0 ? `se descuentan ${unidades(d)}` : `vuelven ${unidades(-d)} al stock`}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Efecto before={antes} after={despues} />

      {err && <p className="error" role="alert">{err}</p>}

      {confirmando ? (
        <div className="confirmar" role="alert">
          <p className="confirmar__texto">
            <b>¿Eliminar esta venta?</b>{' '}
            {vuelven.length > 0
              ? `Vuelven al stock: ${vuelven.map(([id, d]) => `${-d}× ${nombreDe(id, 'joya')}`).join(', ')}.`
              : 'No hay unidades que devolver al stock.'}{' '}
            No se puede deshacer.
          </p>
          <Efecto before={antes} after={sinOrden} titulo="La caja queda así" />
          <div className="acciones">
            <button type="button" className="btn o" onClick={() => setConfirmando(false)} disabled={busy} autoFocus>
              Volver
            </button>
            <button type="button" className="btn btn--peligro" onClick={remove} disabled={busy}>
              Sí, eliminar venta
            </button>
          </div>
        </div>
      ) : (
        <div className="acciones acciones--pie">
          <button type="button" className="btn o btn--peligro-suave" onClick={() => setConfirmando(true)} disabled={busy}>
            <Trash aria-hidden="true" />
            Eliminar venta
          </button>
          <span className="acciones__relleno" />
          <button type="button" className="btn o" onClick={close} disabled={busy}>Cancelar</button>
          <button className="btn" disabled={busy || excedido}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      )}
    </form>
  );
}

export default function SaleEditor({ order, onClose, ...rest }) {
  return (
    <Dialog title="Editar venta" onClose={onClose}>
      <SaleForm order={order} {...rest} />
    </Dialog>
  );
}

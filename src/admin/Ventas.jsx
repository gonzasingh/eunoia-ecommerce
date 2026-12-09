import { useState } from 'react';
import { PencilSimple } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { PAY_METHODS } from '../utils/constants';
import { formatDate, money0, weekKey, weekRange } from '../utils/format';
import { addPayment, assignMethod, cancelOrder, confirmOrder } from '../services/orders';
import { orderStatus, paidAmount } from './money';
import { Opts, Punto, Tag, useAction } from './ui';
import SaleEditor from './SaleEditor';

const ORIGEN = { web: ' · pedido web', manual: ' · fuera de la web' };

function OrderRow({ o, onOpen }) {
  const { user } = useAuth();
  const { busy, err, run } = useAction();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('transferencia');

  const paid = paidAmount(o);
  const debt = o.total - paid;
  const pending = o.status === 'pendiente';
  const cancelled = o.status === 'cancelado';
  const unassigned = (o.pays || []).some((p) => p.method === 'sin_asignar');
  const c = o.customer || {};
  const resumen = (o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ');
  const cobrable = !cancelled && debt > 0;

  const pay = async (e) => {
    e.preventDefault();
    const a = Math.min(Number(amount), debt);
    if (!(a > 0)) return;
    if (await run(() => addPayment(o.id, { amount: a, method, by: user.email }))) setAmount('');
  };

  return (
    <article className="fila fila--venta">
      <div className="fila__cuerpo">
        <button type="button" className="fila__abrir" onClick={onOpen}>
          <span className="sr-only">Editar venta: </span>
          {resumen || 'Venta sin joyas'}
        </button>
        <p className="fila__meta">
          {c.name || 'Sin nombre'} · #{o.number || o.id} · {formatDate(o.createdAt)}
          {ORIGEN[o.source] || ''}
        </p>
        {o.source === 'web' && c.address && (
          <p className="fila__meta">
            Envío: {c.address}, {c.city}, {c.province} (CP {c.cp}) · pago: {PAY_METHODS[o.paymentMethod] || o.paymentMethod}
          </p>
        )}
        {pending && <p className="fila__alerta">Pedido web sin confirmar: el stock todavía no se descontó.</p>}
      </div>

      <div className="fila__cobro">
        <div className="progreso" aria-hidden="true">
          <span className="progreso__relleno" style={{ '--avance': o.total ? Math.min(1, paid / o.total) : 0 }} />
        </div>
        <p className="fila__monto">
          <b>{money0(paid)}</b> de {money0(o.total)}
        </p>
        <p className="fila__meta">{cancelled ? 'Cancelado' : debt > 0 ? `Debe ${money0(debt)}` : 'Pagado'}</p>
      </div>

      {cancelled ? <Tag c="ago">Cancelado</Tag> : <Tag c={orderStatus(o)} />}
      <PencilSimple className="fila__lapiz" aria-hidden="true" />

      {(pending || cobrable || unassigned || err) && (
        <div className="fila__acciones">
          {pending && (
            <div className="acciones">
              <button className="btn btn--chico" disabled={busy} onClick={() => run(() => confirmOrder(o.id))}>
                Confirmar y descontar stock
              </button>
              <button className="btn o btn--chico" disabled={busy} onClick={() => run(() => cancelOrder(o.id))}>
                Cancelar
              </button>
            </div>
          )}
          {cobrable && (
            <form className="cobrar" onSubmit={pay}>
              <input
                type="number"
                min="1"
                max={debt}
                required
                placeholder="Monto"
                aria-label="Monto a cobrar"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <select aria-label="Medio de pago" value={method} onChange={(e) => setMethod(e.target.value)}>
                <Opts o={PAY_METHODS} />
              </select>
              <button className="btn o btn--chico" disabled={busy}>Cobrar</button>
            </form>
          )}
          {unassigned && (
            <select
              className="cobrar__medio"
              aria-label="Asignar medio de pago"
              value=""
              disabled={busy}
              onChange={(e) => e.target.value && run(() => assignMethod([o], e.target.value))}
            >
              <Opts o={PAY_METHODS} blank="Asignar medio de cobro…" />
            </select>
          )}
          {err && <p className="error" role="alert">{err}</p>}
        </div>
      )}
    </article>
  );
}

export default function Ventas({ orders, products, movements, cash }) {
  const [editingId, setEditingId] = useState(null);
  const live = orders.filter((o) => o.status !== 'cancelado');
  const n = (k) => live.filter((o) => orderStatus(o) === k).length;
  const debt = live.reduce((s, o) => s + o.total - paidAmount(o), 0);
  const units = products.reduce((s, p) => s + (p.stock || 0), 0);
  const weeks = [...new Set(orders.map((o) => weekKey(new Date(o.createdAt))))].sort((a, b) => b - a);
  const editing = orders.find((o) => o.id === editingId);

  return (
    <>
      <div className="resumen">
        {[['az', 'Disponible', `${units} unid.`], ['v', 'Vendido', n('v')], ['pa', 'Venta parcial', n('pa')], ['d', 'En deuda', n('d')]].map(([c, t, x]) => (
          <div className="dato" key={c}>
            <p className="dato__rotulo"><Punto c={c} />{t}</p>
            <p className="dato__valor">{x}</p>
          </div>
        ))}
        <div className="dato">
          <p className="dato__rotulo">Pendiente de cobro</p>
          <p className="dato__valor">{money0(debt)}</p>
        </div>
      </div>

      {orders.length === 0 && <p className="vacio">Todavía no hay ventas registradas.</p>}

      {weeks.map((w) => {
        const list = orders.filter((o) => weekKey(new Date(o.createdAt)) === w);
        return (
          <section className="semana" key={w}>
            <h2 className="semana__titulo">{weekRange(new Date(list[0].createdAt))}</h2>
            <div className="tarjeta tarjeta--lista">
              {list.map((o) => (
                <OrderRow key={o.id} o={o} onOpen={() => setEditingId(o.id)} />
              ))}
            </div>
          </section>
        );
      })}

      {editing && (
        <SaleEditor
          order={editing}
          orders={orders}
          movements={movements}
          cash={cash}
          products={products}
          onClose={() => setEditingId(null)}
        />
      )}
    </>
  );
}

import { useState } from 'react';
import { Trash } from '@phosphor-icons/react';
import { MOVE_CATS } from '../utils/constants';
import { formatTime, fromInputDate, money0, toInputDate } from '../utils/format';
import { deleteMovement, updateMovement } from '../services/admin';
import { computeCash } from './money';
import Dialog, { useDialog } from './Dialog';
import { Campo, Efecto, Opts, useAction } from './ui';

export const MOVE_METHODS = { efectivo: 'Efectivo', cuenta: 'Cuenta' };
const DESTINOS = Object.fromEntries(Object.entries(MOVE_CATS).filter(([k]) => k !== 'otro'));

function MovementForm({ movement, orders, movements, cash }) {
  const { close } = useDialog();
  const { busy, err, run } = useAction();
  const [confirmando, setConfirmando] = useState(false);
  const [f, setF] = useState({
    type: movement.type,
    amount: movement.amount,
    method: movement.method,
    category: movement.category === 'otro' ? 'reinversion' : movement.category,
    note: movement.note || '',
    date: toInputDate(movement.createdAt),
  });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const amount = Number(f.amount) || 0;
  const borrador = {
    ...movement,
    type: f.type,
    amount,
    method: f.method,
    category: f.type === 'ingreso' ? 'otro' : f.category,
  };
  const start = cash.start;
  const antes = computeCash({ orders, movements, start }).x;
  const despues = computeCash({ orders, movements: movements.map((m) => (m.id === movement.id ? borrador : m)), start }).x;
  const sinMovimiento = computeCash({ orders, movements: movements.filter((m) => m.id !== movement.id), start }).x;

  async function save(e) {
    e.preventDefault();
    if (!(amount > 0)) return;
    const createdAt = f.date === toInputDate(movement.createdAt) ? movement.createdAt : fromInputDate(f.date);
    const ok = await run(() =>
      updateMovement(movement.id, {
        type: f.type,
        amount,
        method: f.method,
        category: borrador.category,
        note: f.note.trim(),
        createdAt,
      })
    );
    if (ok) close();
  }

  async function remove() {
    if (await run(() => deleteMovement(movement.id))) close();
  }

  return (
    <form className="formulario" onSubmit={save}>
      <p className="dialogo__sub">
        Registrado a las {formatTime(movement.createdAt)} hs{movement.by ? ` por ${movement.by}` : ''}
      </p>

      <div className="campos">
        <Campo label="Tipo">
          <select value={f.type} onChange={set('type')}>
            <Opts o={{ egreso: 'Egreso', ingreso: 'Ingreso' }} />
          </select>
        </Campo>
        <Campo label="Monto">
          <input type="number" min="1" required value={f.amount} onChange={set('amount')} />
        </Campo>
        <Campo label="Medio">
          <select value={f.method} onChange={set('method')}>
            <Opts o={MOVE_METHODS} />
          </select>
        </Campo>
        {f.type === 'egreso' && (
          <Campo label="Destino">
            <select value={f.category} onChange={set('category')}>
              <Opts o={DESTINOS} />
            </select>
          </Campo>
        )}
        <Campo label="Detalle" className="campo--ancho">
          <input value={f.note} onChange={set('note')} />
        </Campo>
        <Campo label="Fecha">
          <input type="date" required value={f.date} onChange={set('date')} />
        </Campo>
      </div>

      <Efecto before={antes} after={despues} />

      {err && <p className="error" role="alert">{err}</p>}

      {confirmando ? (
        <div className="confirmar" role="alert">
          <p className="confirmar__texto">
            <b>¿Eliminar este movimiento de {money0(movement.amount)}?</b> Los saldos vuelven a como estaban antes de registrarlo. No se puede deshacer.
          </p>
          <Efecto before={antes} after={sinMovimiento} titulo="La caja queda así" />
          <div className="acciones">
            <button type="button" className="btn o" onClick={() => setConfirmando(false)} disabled={busy} autoFocus>
              Volver
            </button>
            <button type="button" className="btn btn--peligro" onClick={remove} disabled={busy}>
              Sí, eliminar
            </button>
          </div>
        </div>
      ) : (
        <div className="acciones acciones--pie">
          <button type="button" className="btn o btn--peligro-suave" onClick={() => setConfirmando(true)} disabled={busy}>
            <Trash aria-hidden="true" />
            Eliminar
          </button>
          <span className="acciones__relleno" />
          <button type="button" className="btn o" onClick={close} disabled={busy}>Cancelar</button>
          <button className="btn" disabled={busy || !(amount > 0)}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      )}
    </form>
  );
}

export default function MovementEditor({ movement, onClose, ...rest }) {
  return (
    <Dialog title="Editar movimiento" onClose={onClose}>
      <MovementForm movement={movement} {...rest} />
    </Dialog>
  );
}

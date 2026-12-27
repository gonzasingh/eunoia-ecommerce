import { useState } from 'react';
import { PencilSimple } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { MOVE_CATS, PAY_METHODS } from '../utils/constants';
import { formatDate, formatTime, money0, signed0 } from '../utils/format';
import { addMovement, saveCash } from '../services/admin';
import { assignMethod } from '../services/orders';
import { computeCash } from './money';
import { Campo, Opts, Tag, useAction } from './ui';
import MovementEditor, { MOVE_METHODS } from './MovementEditor';

const CUENTAS = [['cash', 'Efectivo'], ['bank', 'Cuenta (transferencias y tarjeta)']];
const DESTINOS = Object.fromEntries(Object.entries(MOVE_CATS).filter(([k]) => k !== 'otro'));
const PAGINA = 30;

export default function Caja({ orders, movements, cash }) {
  const { user } = useAuth();
  const { busy, err, run } = useAction();
  const { x, byCat, unassigned, debt } = computeCash({ orders, movements, start: cash.start });
  const [f, setF] = useState({ type: 'egreso', amount: '', method: 'efectivo', category: 'reinversion', note: '' });
  const [shown, setShown] = useState(PAGINA);
  const [editingId, setEditingId] = useState(null);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const editing = movements.find((m) => m.id === editingId);

  async function submit(e) {
    e.preventDefault();
    const amount = Number(f.amount);
    if (!(amount > 0)) return;
    const category = f.type === 'ingreso' ? 'otro' : f.category;
    if (await run(() => addMovement({ type: f.type, amount, method: f.method, category, note: f.note.trim(), by: user.email }))) {
      setF((s) => ({ ...s, amount: '', note: '' }));
    }
  }

  return (
    <>
      <div className="saldos">
        {CUENTAS.map(([k, label]) => {
          const diff = Math.round((Number(cash.real[k]) - x[k]) * 100) / 100;
          return (
            <section className="tarjeta saldo" key={k}>
              <h2 className="saldo__titulo">{label}</h2>
              <p className="dato__rotulo">Debería tener</p>
              <p className="dato__valor dato__valor--grande">{signed0(x[k])}</p>
              <Campo label="Tiene (real)">
                <input
                  key={cash.real[k]}
                  type="number"
                  defaultValue={cash.real[k]}
                  onBlur={(e) => Number(e.target.value) !== Number(cash.real[k]) && run(() => saveCash({ real: { [k]: Number(e.target.value) || 0 } }))}
                />
              </Campo>
              <p className="saldo__dif">
                <Tag c={diff === 0 ? 'v' : 'd'}>{diff === 0 ? 'Cuadra' : diff < 0 ? 'Faltan' : 'Sobran'}</Tag>
                <b>{money0(Math.abs(diff))}</b>
              </p>
            </section>
          );
        })}
      </div>

      <section className="tarjeta">
        <h2 className="tarjeta__titulo">Saldo inicial</h2>
        <p className="tarjeta__texto">Lo que había antes de empezar a registrar. Pendiente de cobro por ventas: {money0(debt)}.</p>
        <div className="campos">
          <Campo label="Efectivo">
            <input
              key={`s1${cash.start.cash}`}
              type="number"
              defaultValue={cash.start.cash}
              onBlur={(e) => Number(e.target.value) !== Number(cash.start.cash) && run(() => saveCash({ start: { cash: Number(e.target.value) || 0 } }))}
            />
          </Campo>
          <Campo label="Cuenta">
            <input
              key={`s2${cash.start.bank}`}
              type="number"
              defaultValue={cash.start.bank}
              onBlur={(e) => Number(e.target.value) !== Number(cash.start.bank) && run(() => saveCash({ start: { bank: Number(e.target.value) || 0 } }))}
            />
          </Campo>
        </div>
        {unassigned > 0 && (
          <div className="aviso">
            <p>
              Hay {money0(unassigned)} cobrados sin medio de pago asignado (efectivo o transferencia), por eso todavía no suman a la caja.
              Asignalos todos juntos o uno por uno en Ventas.
            </p>
            <select aria-label="Asignar medio a todos los cobros" value="" disabled={busy} onChange={(e) => e.target.value && run(() => assignMethod(orders, e.target.value))}>
              <Opts o={PAY_METHODS} blank="Asignar a todos…" />
            </select>
          </div>
        )}
      </section>

      <section className="seccion">
        <h2 className="seccion__titulo">Egresos por destino</h2>
        <div className="resumen">
          {Object.entries(DESTINOS).map(([k, label]) => (
            <div className="dato" key={k}>
              <p className="dato__rotulo">{label}</p>
              <p className="dato__valor">{money0(byCat[k] || 0)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="tarjeta">
        <h2 className="tarjeta__titulo">Registrar movimiento</h2>
        <form className="formulario" onSubmit={submit}>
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
          </div>
          {err && <p className="error" role="alert">{err}</p>}
          <div className="acciones">
            <button className="btn" disabled={busy}>Registrar</button>
          </div>
        </form>
      </section>

      <section className="seccion">
        <h2 className="seccion__titulo">Movimientos</h2>
        {movements.length === 0 ? (
          <p className="vacio">Todavía no hay movimientos.</p>
        ) : (
          <div className="tarjeta tarjeta--lista">
            <ul className="movimientos">
              {movements.slice(0, shown).map((m) => (
                <li key={m.id}>
                  <button type="button" className="movimiento" onClick={() => setEditingId(m.id)}>
                    <span className="sr-only">Editar movimiento: </span>
                    <span className="movimiento__fecha">
                      {formatDate(m.createdAt)}
                      <small>{formatTime(m.createdAt)} hs</small>
                    </span>
                    <span className="movimiento__detalle">
                      <b>{MOVE_CATS[m.category] || m.category}</b>
                      {m.note && <small>{m.note}</small>}
                    </span>
                    <span className="movimiento__medio">
                      {MOVE_METHODS[m.method] || m.method}
                      {m.by && <small>{m.by}</small>}
                    </span>
                    <span className={m.type === 'ingreso' ? 'movimiento__monto movimiento__monto--ingreso' : 'movimiento__monto'}>
                      {m.type === 'ingreso' ? '+' : '−'}
                      {money0(m.amount)}
                    </span>
                    <PencilSimple className="fila__lapiz" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {movements.length > shown && (
          <div className="acciones acciones--centro">
            <button className="btn o" onClick={() => setShown((n) => n + PAGINA)}>
              Mostrar más ({movements.length - shown} restantes)
            </button>
          </div>
        )}
      </section>

      {editing && (
        <MovementEditor movement={editing} orders={orders} movements={movements} cash={cash} onClose={() => setEditingId(null)} />
      )}
    </>
  );
}

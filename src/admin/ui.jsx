import { useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { signed0 } from '../utils/format';

export const LB = { az: 'Disponible', v: 'Vendido', pa: 'Venta parcial', d: 'En deuda', ago: 'Agotado' };

export const Punto = ({ c }) => <span className={`punto punto--${c}`} aria-hidden="true" />;

export const Tag = ({ c, children }) => (
  <span className="etiqueta">
    <Punto c={c} />
    {children || LB[c]}
  </span>
);

export const Opts = ({ o, blank }) => (
  <>
    {blank !== undefined && <option value="">{blank}</option>}
    {Object.entries(o).map(([k, v]) => (
      <option key={k} value={k}>{v}</option>
    ))}
  </>
);

export { default as Campo } from '../components/Campo';

const CUENTAS = [['cash', 'Efectivo'], ['bank', 'Cuenta']];

export function Efecto({ before, after, titulo = 'Así queda la caja' }) {
  const filas = CUENTAS.filter(([k]) => Math.abs(after[k] - before[k]) > 0.004);
  if (!filas.length) return null;
  return (
    <div className="efecto">
      <p className="efecto__titulo">{titulo}</p>
      <ul className="efecto__lista">
        {filas.map(([k, label]) => (
          <li key={k}>
            <span>{label}</span>
            <span className="efecto__valores">
              {signed0(before[k])}
              <ArrowRight aria-hidden="true" />
              <b>{signed0(after[k])}</b>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function run(fn) {
    setBusy(true);
    setErr('');
    try {
      await fn();
      return true;
    } catch (e) {
      setErr(e.code === 'permission-denied' ? 'Firestore no te dio permiso. Revisá firestore.rules.' : e.message || 'No se pudo completar la acción.');
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, err, run };
}

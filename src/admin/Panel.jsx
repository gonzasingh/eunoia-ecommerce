import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAdminData } from './useAdminData';
import { Tag } from './ui';
import Ventas from './Ventas';
import Stock from './Stock';
import Caja from './Caja';
import './panel.css';

const TITLES = { ventas: 'Ventas', stock: 'Stock', caja: 'Caja' };

export default function Panel() {
  const data = useAdminData();
  const { pathname } = useLocation();
  const section = pathname.split('/')[2] || 'ventas';

  return (
    <div className="panel">
      <header className="panel__cabecera">
        <h1 className="panel__titulo">{TITLES[section] || 'Panel'}</h1>
        {section !== 'caja' && (
          <ul className="semaforo" aria-label="Referencias del semáforo">
            {['az', 'v', 'pa', 'd'].map((c) => (
              <li key={c}><Tag c={c} /></li>
            ))}
          </ul>
        )}
      </header>

      {data.error && (
        <p className="error" role="alert">
          {data.error.code === 'permission-denied'
            ? 'Firestore no te dejó leer los datos del panel. Revisá que los UID de Kiara y Matías estén en firestore.rules y que las reglas estén publicadas.'
            : 'No se pudieron cargar los datos del panel. Recargá la página.'}
        </p>
      )}
      {data.loading && !data.error && <p className="vacio">Cargando datos…</p>}

      {!data.loading && !data.error && (
        <Routes>
          <Route index element={<Ventas orders={data.orders} products={data.products} movements={data.movements} cash={data.cash} />} />
          <Route path="stock" element={<Stock products={data.products} lots={data.lots} />} />
          <Route path="caja" element={<Caja orders={data.orders} movements={data.movements} cash={data.cash} />} />
          <Route path="*" element={<Navigate to="/socios" replace />} />
        </Routes>
      )}
    </div>
  );
}

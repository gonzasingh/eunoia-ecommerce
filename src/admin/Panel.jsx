import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAdminData } from './useAdminData';
import { Tag } from './ui';
import Ventas from './Ventas';
import Stock from './Stock';
import Caja from './Caja';
import Banners from './Banners';
import Isla from './Isla';
import Notificaciones from './Notificaciones';
import { useNotificaciones, useNovedades } from './useNotificaciones';
import './panel.css';

const TITLES = { ventas: 'Ventas', stock: 'Stock', caja: 'Caja', banners: 'Banners', notificaciones: 'Notificaciones' };
const SIN_SEMAFORO = ['caja', 'banners', 'notificaciones'];
const EJEMPLO = { tipo: 'pedido', titulo: 'Pedido nuevo de Lucía', detalle: 'Este es un ejemplo de cómo llega.' };

export default function Panel() {
  const data = useAdminData();
  const { pathname } = useLocation();
  const section = pathname.split('/')[2] || 'ventas';
  const navigate = useNavigate();
  const { user } = useAuth();
  const avisos = useNotificaciones(user.uid);
  const { cola, setCola, lista } = useNovedades({
    orders: data.orders,
    cargando: data.loading || Boolean(data.error),
    uid: user.uid,
    tipos: avisos.tipos,
    enSegundoPlano: avisos.activo && !avisos.conectado,
  });

  useEffect(() => {
    const limpiar = () => !document.hidden && navigator.clearAppBadge?.().catch(() => {});
    const alMensaje = ({ data: pedido, ports }) => {
      if (pedido?.enPanel) ports[0].postMessage(true);
      if (pedido?.irA) navigate(pedido.irA);
    };
    limpiar();
    document.addEventListener('visibilitychange', limpiar);
    navigator.serviceWorker?.addEventListener('message', alMensaje);
    return () => {
      document.removeEventListener('visibilitychange', limpiar);
      navigator.serviceWorker?.removeEventListener('message', alMensaje);
    };
  }, [navigate]);

  return (
    <div className="panel">
      <header className="panel__cabecera">
        <h1 className="panel__titulo">{TITLES[section] || 'Panel'}</h1>
        {!SIN_SEMAFORO.includes(section) && (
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
          <Route path="banners" element={<Banners />} />
          <Route
            path="notificaciones"
            element={
              <Notificaciones
                avisos={avisos}
                lista={lista}
                alProbar={() => setCola((c) => [...c, { ...EJEMPLO, id: `ejemplo-${Date.now()}`, url: '/socios/notificaciones' }])}
              />
            }
          />
          <Route path="*" element={<Navigate to="/socios" replace />} />
        </Routes>
      )}

      <Isla cola={cola} setCola={setCola} alVer={(a) => navigate(a.url)} alVerTodos={() => navigate('/socios/notificaciones')} />
    </div>
  );
}

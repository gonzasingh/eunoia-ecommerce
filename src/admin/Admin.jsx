import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Panel from './Panel';

export default function Admin() {
  const { user, loading, isAdmin, logout } = useAuth();

  if (loading) {
    return (
      <section className="acceso">
        <p className="mute" role="status">Cargando…</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="acceso">
        <h1>Zona de socios</h1>
        <p className="mute">Esta parte es solo para socios.</p>
        <Link className="btn" to="/ingresar">Ingresar</Link>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="acceso">
        <h1>Zona de socios</h1>
        <p className="mute">Tu usuario ({user.email}) no tiene acceso de socio.</p>
        <button className="btn o" onClick={logout}>Salir</button>
      </section>
    );
  }

  return <Panel />;
}
